# Speed, repeat, starting from a note, and the beat marker

Issues #34 to #37. Both Edit and Practice play through `useScorePlayback`, so each control is built once and shown on both pages.

## What people see

- **Speed** panel: the tempo name and beats a minute, a slider with a minus and a plus button for one beat a minute at a time, and a button for each tempo name (Largo 50, Adagio 70, Andante 88, Moderato 112, Allegro 132, Presto 180). "Original" goes back. The range is half to one and a half times the speed of the song, as stretched sound gets worse beyond that. Names outside the range are left out.
- **Repeat** panel: off, the whole piece, or a section. A section is chosen by first and last measure with minus and plus buttons, which work with touch and the keyboard. A band behind the staff marks the section.
- **Beat marker** switch: hides only the moving band. The score still follows.
- **Start from a note** in Practice: pressing a note moves playback there. The left and right arrow keys do the same when the score has focus.

Speed and the beat marker are saved with the song, as optional settings, so `VERSION` stays the same: an older app leaves them out. The repeat is not saved.

## How it works

- Positions stay in the seconds of the song at its own speed. Only `Player` knows how fast they pass, so the score, the clicks and the saved place need no change.
- The violin and the metronome are made again at the new speed. Recordings are stretched with WSOLA (`stretch.ts`): short pieces are laid over each other where their waves agree, which changes the length and keeps the pitch.
- A stretched recording is made a few seconds ahead while it plays (`stretchedSource.ts`), because a whole stretched copy of a long song could take hundreds of megabytes.
- Repeats are part of the audio schedule, so there is no gap and they continue in a tab in the background.
- The section follows the first time its measures are heard, so a repeat sign inside it is played.
- Audio exports keep the original speed.
