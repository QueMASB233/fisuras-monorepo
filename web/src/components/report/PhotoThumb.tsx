import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { urgencyMeta } from '../../lib/constants';
import type { CategoryId } from '../../types/db';
import { CategoryIcon } from './CategoryIcon';

export function PhotoThumb({
  src,
  category,
  urgency,
  className,
  alt = '',
}: {
  src?: string | null;
  category: CategoryId;
  urgency: number;
  className?: string;
  alt?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const color = urgencyMeta(urgency).color;
  if (!src || failed) {
    return (
      <div
        className={clsx('flex items-center justify-center text-white', className)}
        style={{ background: `linear-gradient(160deg, ${color}, #111)` }}
      >
        <CategoryIcon category={category} size={28} />
      </div>
    );
  }
  return <img src={src} alt={alt} className={clsx('object-cover', className)} onError={() => setFailed(true)} />;
}
