import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { decodeSong } from '@/core/audio/decode';
import { SAMPLE_RATE } from '@/core/audio/types';
import { type Engine, EngineError, type FailureReason, type LogEntry, type Update } from '@/core/engine/types';
import { WORTH_RETRYING } from '@/core/project/failures';
import {
  applyHistory,
  changeCount,
  NO_HISTORY,
  record,
  redo,
  reset,
  type ScoreHistory,
  undo,
} from '@/core/project/history';
import type { Library, SavedSong } from '@/core/project/library';
import { openPracticeFile, savePracticeFile } from '@/core/project/practiceFile';
import {
  type Job,
  type OpenProject,
  type Problem,
  ProjectContext,
  type ProjectStore,
} from '@/core/project/projectStore';
import type { Source } from '@/core/project/sources';
import type { PracticeSettings, Project } from '@/core/project/types';
import { useAutosave } from '@/core/project/useAutosave';
import { toMusicXml } from '@/core/score/musicxml';
import { makeScore } from '@/core/score/score';
import { useT } from '@/i18n/useT';
import { download } from '@/shared/download';
import { fileSlug, formatTime } from '@/shared/format';
import { PATHS, songPath } from './paths';

const DEFAULT_SETTINGS: PracticeSettings = { difficulty: 'Beginner', accompaniment: 'backing-metronome', position: 0 };

/** Holds the song being worked on, and keeps it saved in this browser. */
export function ProjectProvider({
  engine,
  library,
  children,
}: {
  engine: Engine;
  library: Library;
  children: ReactNode;
}) {
  const t = useT();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [job, setJob] = useState<Job>();
  const [problem, setProblem] = useState<Problem>();
  const [project, setProject] = useState<Project>();
  const [songs, setSongs] = useState<SavedSong[]>();
  const running = useRef<AbortController>(null);
  const opening = useRef<string>(undefined);
  const open = useWrittenProject(project);
  const { status: saving, alreadySaved, forget, retry } = useAutosave(library, project);
  const isUnsaved = saving === 'no-space' || saving === 'blocked';

  // Leaving the processing page, by any route, cancels the work.
  useEffect(() => {
    if (pathname === PATHS.processing) return;
    running.current?.abort();
    running.current = null;
  }, [pathname]);

  const page = useRef(pathname);
  useEffect(() => {
    page.current = pathname;
  }, [pathname]);

  const hasSomethingToLose = Boolean(job) || saving !== 'saved';
  useEffect(() => {
    if (!hasSomethingToLose) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasSomethingToLose]);

  const mayReplaceSong = () => !isUnsaved || window.confirm(t('save.confirmLeave'));

  const process = async (source: Source) => {
    if (!mayReplaceSong()) return;
    const controller = new AbortController();
    const { signal } = controller;
    running.current = controller;
    signal.addEventListener('abort', () => setJob(undefined));
    setProblem(undefined);
    setJob({ source, progress: { step: 'tools', fraction: 0 }, log: [] });
    void navigate(PATHS.processing);
    try {
      const original = await decodeSong(await source.load(signal));
      signal.throwIfAborted();
      const duration = original.left.length / SAMPLE_RATE;
      const opened: LogEntry = { id: 'log.opened', values: { name: source.fileName, time: formatTime(duration) } };
      const onUpdate = ({ log, ...progress }: Update) => {
        if (signal.aborted) return;
        setJob((job) => job && { ...job, progress, log: log ? [...job.log, log] : job.log });
      };
      setJob((job) => job && { ...job, seconds: duration, log: [opened] });
      const analysis = await engine.analyse(original, onUpdate, signal);
      signal.throwIfAborted();
      const { title, fileName } = source;
      const id = crypto.randomUUID();
      setProject({ id, title, fileName, duration, original, ...analysis, settings: DEFAULT_SETTINGS });
      void navigate(songPath(id, 'review'), { replace: true });
    } catch (error) {
      if (signal.aborted) return;
      console.error(error);
      const reason = reasonFor(error);
      void navigate(PATHS.import, { replace: true });
      setProblem({ reason, retry: WORTH_RETRYING.has(reason) ? source : undefined });
    }
  };

  const openFile = async (file: File) => {
    if (!mayReplaceSong()) return;
    try {
      const song = await openPracticeFile(file);
      setProject(song);
      setProblem(undefined);
      void navigate(songPath(song.id, 'practice'));
    } catch (error) {
      setProblem({ reason: reasonFor(error) });
      void navigate(PATHS.import);
    }
  };

  const openSong = useCallback(
    async (id: string) => {
      if (opening.current === id) return;
      opening.current = id;
      const song = await library.open(id).catch((error) => void console.error(error));
      // Another song may have been asked for while this one was being read.
      if (opening.current !== id) return;
      opening.current = undefined;
      if (song) {
        alreadySaved(song);
        setProject(song);
        setProblem(undefined);
      } else if (page.current.includes(encodeURIComponent(id))) {
        setProblem({ reason: 'song-not-found' });
        void navigate(PATHS.songs, { replace: true });
      }
    },
    [library, navigate, alreadySaved],
  );

  const readSongs = useCallback(async () => {
    setSongs(await library.list().catch(() => []));
  }, [library]);

  const changeHistory = (change: (history: ScoreHistory) => ScoreHistory) =>
    setProject((p) => {
      if (!p) return p;
      const { difficulty } = p.settings;
      const before = p.edits?.[difficulty] ?? NO_HISTORY;
      const after = change(before);
      return after === before ? p : { ...p, edits: { ...p.edits, [difficulty]: after } };
    });

  const store: ProjectStore = {
    job,
    problem,
    open,
    saving,
    songs,
    process,
    openFile,
    openSong,
    readSongs,
    renameSong: async (id, title) => {
      if (project?.id === id) setProject({ ...project, title });
      await library.rename(id, title).catch(console.error);
      await readSongs();
    },
    deleteSong: async (id) => {
      forget(id);
      if (project?.id === id) setProject(undefined);
      await library.remove(id).catch(console.error);
      // There may be room now for what could not be saved before.
      await retry();
      await readSongs();
    },
    changeSettings: (settings) => setProject((p) => p && { ...p, settings: { ...p.settings, ...settings } }),
    changeScore: (score) => changeHistory((history) => record(history, score)),
    undo: () => changeHistory(undo),
    redo: () => changeHistory(redo),
    resetScore: () => changeHistory(reset),
    saveFile: () => {
      if (project) download(`${fileSlug(project.title)}.counterpart`, savePracticeFile(project));
    },
  };
  return <ProjectContext value={store}>{children}</ProjectContext>;
}

const reasonFor = (error: unknown): FailureReason => (error instanceof EngineError ? error.reason : 'failed');

/** Rewrites the score only when the notes or difficulty change, not on every setting. */
function useWrittenProject(project: Project | undefined): OpenProject | undefined {
  const t = useT();
  const { melody, grid, title = '' } = project ?? {};
  const difficulty = project?.settings.difficulty;
  const generated = useMemo(
    () => (melody && grid && difficulty ? makeScore(melody, grid, difficulty) : undefined),
    [melody, grid, difficulty],
  );
  const history = difficulty && project?.edits?.[difficulty];
  const written = useMemo(() => {
    if (!generated) return undefined;
    const score = applyHistory(generated, history);
    return { score, musicXml: toMusicXml(score, title, t('score.part')) };
  }, [generated, history, title, t]);
  return (
    project &&
    written && {
      project,
      ...written,
      changes: changeCount(history),
      canUndo: Boolean(history?.past.length),
      canRedo: Boolean(history?.future.length),
    }
  );
}
