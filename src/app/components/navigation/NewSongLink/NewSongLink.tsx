import { PATHS } from '@/app/paths';
import { ButtonLink } from '@/design-system/components/actions/ButtonLink/ButtonLink';
import { useT } from '@/i18n/useT';

export function NewSongLink() {
  const t = useT();
  return (
    <ButtonLink to={PATHS.import}>
      <span aria-hidden="true">+</span> {t('songs.new')}
    </ButtonLink>
  );
}
