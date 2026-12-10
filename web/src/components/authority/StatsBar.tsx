import type { Stats } from '../../types/db';

export function StatsBar({ stats }: { stats: Stats | null }) {
  const items = [
    { label: 'Abiertos', value: stats?.abiertos },
    { label: 'Críticos', value: stats?.criticos_abiertos },
    { label: 'En revisión', value: stats?.en_revision },
    { label: 'Resueltos, 7 días', value: stats?.resueltos_7d },
    { label: 'Más afectada', value: stats?.provincia_mas_afectada ?? '—' },
  ];
  return (
    <div className="snap-row flex gap-2 overflow-x-auto px-4 pb-2">
      {items.map((item) => (
        <div key={item.label} className="min-w-[132px] shrink-0 rounded-[20px] bg-[#1c1c1e] px-4 py-3">
          <div className="truncate text-[20px] font-semibold tracking-[-0.02em]">{item.value ?? '—'}</div>
          <div className="mt-1 text-[13px] tracking-[0.01em] text-secondary">{item.label}</div>
        </div>
      ))}
    </div>
  );
}
