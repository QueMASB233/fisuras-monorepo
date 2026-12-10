import clsx from 'clsx';
import type { ReactNode } from 'react';

export function Badge({
  color,
  children,
  pulse = false,
}: {
  color: string;
  children: ReactNode;
  pulse?: boolean;
}) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold tracking-[0.01em]"
      style={{ backgroundColor: `${color}26`, color }}
    >
      <span className={clsx('h-1.5 w-1.5 rounded-full', pulse && 'critical-pulse')} style={{ background: color }} />
      {children}
    </span>
  );
}
