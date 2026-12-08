import { useEffect, useState } from 'react';
import { removeModels, storedModelBytes } from '@/core/engine/models';
import { Button } from '@/design-system/components/actions/Button/Button';
import { InfoNote } from '@/design-system/components/feedback/InfoNote/InfoNote';
import { useT } from '@/i18n/useT';
import { megabytes } from '@/shared/format';

/** The downloaded models are the largest thing the app keeps, so they can be removed. Hidden when there are none. */
export function AudioTools() {
  const t = useT();
  const [bytes, setBytes] = useState(0);
  useEffect(() => {
    storedModelBytes().then(setBytes, () => {});
  }, []);
  if (!bytes) return null;
  return (
    <InfoNote
      title={t('tools.title', { size: megabytes(bytes) })}
      action={<Button onClick={() => void removeModels().then(() => setBytes(0))}>{t('tools.remove')}</Button>}
    >
      {t('tools.hint')}
    </InfoNote>
  );
}
