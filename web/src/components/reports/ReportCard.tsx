import { Eye } from 'lucide-react';
import { timeAgo } from '../../lib/format';
import { urgencyMeta } from '../../lib/constants';
import type { Report } from '../../types/db';
import { Badge } from '../ui/Badge';
import { PhotoThumb } from '../report/PhotoThumb';

export function ReportCard({ report, onOpen }: { report: Report; onOpen: () => void }) {
  const meta = urgencyMeta(report.urgency);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full gap-3 rounded-[20px] bg-[#1c1c1e] p-3 text-left transition-transform duration-150 ease-out active:scale-[0.98]"
    >
      <PhotoThumb
        src={report.photo_urls[0]}
        category={report.category}
        urgency={report.urgency}
        className="h-16 w-16 shrink-0 rounded-2xl"
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-semibold leading-tight">{report.title}</span>
        <span className="mt-1.5 flex">
          <Badge color={meta.color} pulse={report.urgency === 5}>
            {meta.label}
          </Badge>
        </span>
        <span className="mt-1.5 block truncate text-[13px] tracking-[0.01em] text-secondary">
          {report.canton || report.province || 'Ecuador'} · {timeAgo(report.created_at)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-center justify-center text-secondary">
        <Eye size={18} strokeWidth={1.75} />
        <span className="text-[13px]">{report.confirmations_count}</span>
      </span>
    </button>
  );
}
