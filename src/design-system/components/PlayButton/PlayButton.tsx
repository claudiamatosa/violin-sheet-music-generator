import type { ButtonHTMLAttributes } from 'react';
import { Icon } from '../Icon/Icon';
import './PlayButton.css';

interface PlayButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className' | 'type'> {
  /** Where it sits, as named in Figma. */
  surface: 'score' | 'backing' | 'song';
  playing: boolean;
  /** What pressing it does now, such as "Pause Winter Song". */
  'aria-label': string;
}

export function PlayButton({ surface, playing, ...rest }: PlayButtonProps) {
  return (
    <button type="button" className={`play-button play-button--${surface}`} {...rest}>
      <Icon name={playing ? 'pause' : 'play'} />
    </button>
  );
}
