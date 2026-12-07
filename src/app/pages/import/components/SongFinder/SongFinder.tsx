import { useRef, useState } from 'react';
import { SUGGESTED_SONGS } from '@/core/songs/suggestions';
import type { Song } from '@/core/songs/types';
import { useSongSearch } from '@/core/songs/useSongSearch';
import { Badge } from '@/design-system/components/Badge/Badge';
import { Button } from '@/design-system/components/Button/Button';
import { Choice } from '@/design-system/components/Choice/Choice';
import { useT } from '@/i18n/useT';
import { FinderMessage } from '../FinderMessage/FinderMessage';
import { SongRow } from '../SongRow/SongRow';
import './SongFinder.css';

type Mood = 'all' | 'ballad' | 'upbeat' | 'acoustic';
/** Also used as search words, since Openverse tags are in English. */
const MOODS: Mood[] = ['all', 'ballad', 'upbeat', 'acoustic'];

export function SongFinder({ onImport }: { onImport: (song: Song) => void }) {
  const t = useT();
  const [text, setText] = useState('');
  const [mood, setMood] = useState<Mood>('all');
  const { results, find, clear } = useSongSearch();
  const playing = useRef<HTMLAudioElement>(null);

  const playOnly = (audio: HTMLAudioElement) => {
    if (playing.current !== audio) playing.current?.pause();
    playing.current = audio;
  };

  const showSuggestions = (next: Mood) => {
    setMood(next);
    setText('');
    if (next === 'all') clear();
    else void find(next);
  };

  const browsing = !results || results.query === mood;
  const nothingFound = results?.status === 'ready' && results.songs.length === 0;
  const songs = !results || nothingFound ? SUGGESTED_SONGS : results.songs;

  return (
    <section className="finder" aria-labelledby="finder-title">
      <header>
        <h3 id="finder-title">{t('finder.title')}</h3>
        <Badge name>Openverse</Badge>
      </header>
      <search>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (text.trim()) void find(text.trim());
            else showSuggestions('all');
          }}
        >
          <input
            type="search"
            aria-label={t('finder.placeholder')}
            placeholder={t('finder.placeholder')}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" disabled={results?.status === 'searching'}>
            {t('finder.search')}
          </Button>
        </form>
      </search>

      {browsing && (
        <>
          <p className="finder__intro">
            <strong>{t('finder.suggested')}</strong>
            <span>{t(mood === 'all' ? 'finder.suggestedAll' : 'finder.suggestedMood')}</span>
          </p>
          <Choice
            label={t('mood.label')}
            layout="chips"
            options={MOODS.map((value) => ({ value, label: t(`mood.${value}`) }))}
            value={mood}
            onChange={showSuggestions}
          />
        </>
      )}
      <div aria-live="polite">
        {results?.status === 'searching' && (
          <FinderMessage title={t('finder.searching')} text={t('finder.searchingHint')} />
        )}
        {nothingFound && <FinderMessage title={t('finder.empty')} text={t('finder.emptyHint')} />}
      </div>
      {results?.status === 'unavailable' && (
        <FinderMessage
          error
          title={t('finder.unavailable')}
          text={t('finder.unavailableHint')}
          action={
            <Button appearance="primary" onClick={() => void find(results.query, results.page)}>
              {t('action.tryAgain')}
            </Button>
          }
        />
      )}
      {songs.length > 0 && (
        <ul className="finder__songs">
          {songs.map((song) => (
            <SongRow key={song.id} song={song} onImport={onImport} onPlay={playOnly} />
          ))}
        </ul>
      )}
      {results?.hasMore && (
        <Button onClick={() => void find(results.query, results.page + 1)}>{t('finder.more')}</Button>
      )}
      <p className="caption">{t('finder.licences')}</p>
    </section>
  );
}
