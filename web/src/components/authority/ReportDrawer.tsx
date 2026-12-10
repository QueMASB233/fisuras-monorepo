import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { categoryLabel, propertyLabel, statusLabel, urgencyMeta } from '../../lib/constants';
import { timeAgo } from '../../lib/format';
import type { Report } from '../../types/db';
import { PhotoThumb } from '../report/PhotoThumb';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';

export function ReportDrawer({
  report,
  busy,
  onClose,
  onReview,
  onResolve,
}: {
  report: Report | null;
  busy: boolean;
  onClose: () => void;
  onReview: () => void;
  onResolve: () => void;
}) {
  const [after, setAfter] = useState(false);
  const meta = report ? urgencyMeta(report.urgency) : null;
  const photos = report?.photo_urls ?? [];
  return (
    <Sheet open={Boolean(report)} onClose={onClose}>
      {report && meta && (
        <div className="max-h-[75dvh] overflow-y-auto pb-2">
          <div className="snap-row flex gap-2 overflow-x-auto pb-3">
            {(after && report.resolution_photo_url ? [report.resolution_photo_url] : photos).map((src) => (
              <PhotoThumb key={src} src={src} category={report.category} urgency={report.urgency} className="h-44 w-36 shrink-0 rounded-[20px]" />
            ))}
          </div>
          {report.status === 'resuelto' && (
            <button type="button" onClick={() => setAfter((value) => !value)} className="mb-3 text-[15px] font-semibold text-[#22c55e]">
              {after ? 'Ver el antes' : 'Ver el después'}
            </button>
          )}
          <h2 className="text-[22px] font-semibold tracking-[-0.02em]">{report.title}</h2>
          <p className="mt-2 text-[15px] text-secondary">
            {report.reporter_name ? `Reportado por ${report.reporter_name}` : 'Reportado por un ciudadano'} · {timeAgo(report.created_at)}
          </p>
          <dl className="mt-4 space-y-2 text-[15px]">
            <Row label="Urgencia" value={meta.label} />
            <Row label="Estado" value={statusLabel(report.status)} />
            <Row label="Categoría" value={categoryLabel(report.category)} />
            <Row label="Tipo" value={propertyLabel(report.property_type)} />
            <Row label="Lugar" value={[report.canton, report.province].filter(Boolean).join(', ') || 'Ecuador'} />
            <Row label="Confirmaciones" value={String(report.confirmations_count)} />
          </dl>
          {report.description && <p className="mt-4 text-[17px]">{report.description}</p>}
          {report.resolution_note && <p className="mt-3 text-[15px] text-secondary">{report.resolution_note}</p>}
          <a
            className="mt-4 inline-flex items-center gap-2 text-[17px] font-medium text-[#0A84FF]"
            href={`https://www.google.com/maps?q=${report.lat},${report.lng}`}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={18} strokeWidth={1.75} />
            Abrir en Google Maps
          </a>
          {report.status !== 'resuelto' && (
            <div className="mt-5 space-y-2">
              {report.status === 'abierto' && (
                <Button variant="secondary" disabled={busy} onClick={onReview}>
                  Marcar en revisión
                </Button>
              )}
              <Button disabled={busy} onClick={onResolve}>
                Resolver
              </Button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-separator/40 py-2">
      <dt className="text-secondary">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
