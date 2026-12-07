import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { decodeSong } from '@/core/audio/decode';
import { SAMPLE_RATE } from '@/core/audio/types';
import { type Engine, EngineError, type FailureReason, type LogEntry, type Update } from '@/core/engine/types';
import { WORTH_RETRYING } from '@/core/project/failures';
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
import { toMusicXml } from '@/core/score/musicxml';
import { makeScore } from '@/core/score/score';
import { useT } from '@/i18n/useT';
import { download } from '@/shared/download';
import { fileSlug, formatTime } from '@/shared/format';
import { PATHS } from './paths';

const DEFAULT_SETTINGS: PracticeSettings = { difficulty: 'Beginner', accompaniment: 'backing-metronome', position: 0 };

/** Holds the song being worked on, so it survives moving between pages. */
export function ProjectProvider({ engine, children }: { engine: Engine; children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [job, setJob] = useState<Job>();
  const [problem, setProblem] = useState<Problem>();
  const [project, setProject] = useState<Project>();
  const [openedFromFile, setOpenedFromFile] = useState(false);
  const running = useRef<AbortController>(null);
  const open = useWrittenProject(project, openedFromFile);

  // Leaving the processing page, by any route, cancels the work.
  useEffect(() => {
    if (pathname === PATHS.processing) return;
    running.current?.abort();
    running.current = null;
  }, [pathname]);

  const hasWork = Boolean(job || project);
  useEffect(() => {
    if (!hasWork) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasWork]);

  const process = async (source: Source) => {
    const controller = new AbortController();
    const { signal } = controller;
    running.current = controller;
    signal.addEventListener('abort', () => setJob(undefined));
    setProject(undefined);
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
      const { title, fileName, credit } = source;
      setProject({ title, fileName, credit, duration, original, ...analysis, settings: DEFAULT_SETTINGS });
      setOpenedFromFile(false);
      void navigate(PATHS.review, { replace: true });
    } catch (error) {
      if (signal.aborted) return;
      console.error(error);
      const reason = reasonFor(error);
      setProblem({ reason, retry: WORTH_RETRYING.has(reason) ? source : undefined });
      void navigate(PATHS.import, { replace: true });
    }
  };

  const openFile = async (file: File) => {
    try {
      setProject(await openPracticeFile(file));
      setOpenedFromFile(true);
      setProblem(undefined);
      void navigate(PATHS.practice);
    } catch (error) {
      setProblem({ reason: reasonFor(error) });
    }
  };

  const store: ProjectStore = {
    job,
    problem,
    open,
    process,
    openFile,
    changeSettings: (settings) => setProject((p) => p && { ...p, settings: { ...p.settings, ...settings } }),
    save: (position) => {
      if (!project) return;
      const settings = { ...project.settings, position: position ?? project.settings.position };
      download(`${fileSlug(project.title)}.counterpart`, savePracticeFile({ ...project, settings }));
    },
    discard: () => {
      setProject(undefined);
      setProblem(undefined);
      void navigate(PATHS.import);
    },
  };
  return <ProjectContext value={store}>{children}</ProjectContext>;
}

const reasonFor = (error: unknown): FailureReason => (error instanceof EngineError ? error.reason : 'failed');

/** Rewrites the score only when the notes or difficulty change, not on every setting. */
function useWrittenProject(project: Project | undefined, openedFromFile: boolean): OpenProject | undefined {
  const t = useT();
  const { melody, grid, title = '' } = project ?? {};
  const difficulty = project?.settings.difficulty;
  const written = useMemo(() => {
    if (!melody || !grid || !difficulty) return undefined;
    const score = makeScore(melody, grid, difficulty);
    return { score, musicXml: toMusicXml(score, title, t('score.part')) };
  }, [melody, grid, difficulty, title, t]);
  return project && written && { project, ...written, openedFromFile };
}
