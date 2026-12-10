import clsx from 'clsx';
import { categoryLabel, statusLabel, urgencyMeta } from '../../lib/constants';
import { timeAgo } from '../../lib/format';
import type { Report, ReportStatus } from '../../types/db';
import { PhotoThumb } from '../report/PhotoThumb';

export function ReportTable({
  reports,
  highlight,
  status,
  minUrgency,
  province,
  provinces,
  onStatus,
  onUrgency,
  onProvince,
  onOpen,
}: {
  reports: Report[];
  highlight: Set<string>;
  status: ReportStatus | 'todos';
  minUrgency: number;
  province: string;
  provinces: string[];
  onStatus: (status: ReportStatus | 'todos') => void;
  onUrgency: (level: number) => void;
  onProvince: (province: string) => void;
  onOpen: (report: Report) => void;
}) {
  const statuses: { id: ReportStatus | 'todos'; label: string }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'abierto', label: 'Abiertos' },
    { id: 'en_revision', label: 'En revisión' },
    { id: 'resuelto', label: 'Resueltos' },
  ];
  return (
    <div className="px-4 pb-8">
      <h2 className="mb-3 mt-6 text-[22px] font-semibold tracking-[-0.02em]">Reportes</h2>
      <div className="snap-row mb-3 flex gap-2 overflow-x-auto">
        {statuses.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onStatus(item.id)}
            className={clsx('h-9 shrink-0 rounded-full px-3 text-[13px] font-semibold', status === item.id ? 'bg-[#0A84FF]' : 'bg-[#2c2c2e]')}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {[1, 3, 4].map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => onUrgency(level)}
            className={clsx('h-9 rounded-full px-3 text-[13px] font-semibold', minUrgency === level ? 'bg-white text-black' : 'bg-[#2c2c2e]')}
          >
            Urgencia ≥ {level}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onProvince('')}
          className={clsx('h-9 rounded-full px-3 text-[13px] font-semibold', province === '' ? 'bg-white text-black' : 'bg-[#2c2c2e]')}
        >
          Todo el país
        </button>
        {provinces.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onProvince(item)}
            className={clsx('h-9 rounded-full px-3 text-[13px] font-semibold', province === item ? 'bg-white text-black' : 'bg-[#2c2c2e]')}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {reports.length === 0 && <p className="py-6 text-[15px] text-secondary">No hay reportes con estos filtros.</p>}
        {reports.map((report) => {
          const meta = urgencyMeta(report.urgency);
          return (
            <button
              key={report.id}
              type="button"
              onClick={() => onOpen(report)}
              className={clsx(
                'flex w-full gap-3 rounded-[20px] bg-[#1c1c1e] p-3 text-left',
                highlight.has(report.id) && 'ring-2 ring-[#d946ef]',
              )}
            >
              <PhotoThumb src={report.photo_urls[0]} category={report.category} urgency={report.urgency} className="h-14 w-14 shrink-0 rounded-2xl" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[17px] font-semibold">{report.title}</span>
                <span className="mt-1 block text-[13px] text-secondary">
                  <span style={{ color: meta.color }}>{meta.label}</span>
                  {' · '}
                  {categoryLabel(report.category)} · {report.canton || '—'} · {statusLabel(report.status)}
                </span>
                <span className="mt-1 block text-[13px] text-secondary">
                  {report.confirmations_count} confirmaciones · {timeAgo(report.created_at)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
