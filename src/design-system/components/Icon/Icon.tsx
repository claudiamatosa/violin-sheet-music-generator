const files = import.meta.glob<string>('./svg/*.svg', { query: '?raw', import: 'default', eager: true });

export type IconName =
  | 'arrow'
  | 'chevron'
  | 'current'
  | 'done'
  | 'download'
  | 'error'
  | 'file'
  | 'note'
  | 'pause'
  | 'play'
  | 'signal'
  | 'upload'
  | 'volume'
  | 'waiting'
  | 'wave';

/** Exported from Figma. Takes its colour from the surrounding text. */
export function Icon({ name }: { name: IconName }) {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: these are our own files, bundled with the app.
  return <span className="icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: files[`./svg/${name}.svg`] }} />;
}
