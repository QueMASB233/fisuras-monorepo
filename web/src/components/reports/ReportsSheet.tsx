import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import type { Report } from '../../types/db';
import { ReportCard } from './ReportCard';

function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

function project(velocity: number, deceleration = 0.998) {
  return (velocity / 1000) * deceleration / (1 - deceleration);
}

function stops() {
  const height = window.innerHeight;
  return [96, Math.round(height * 0.45), Math.round(height * 0.85)];
}

export function ReportsSheet({
  reports,
  height,
  dragging,
  includeResolved,
  onHeight,
  onDragging,
  onToggleResolved,
  onOpen,
}: {
  reports: Report[];
  height: number;
  dragging: boolean;
  includeResolved: boolean;
  onHeight: (height: number) => void;
  onDragging: (dragging: boolean) => void;
  onToggleResolved: () => void;
  onOpen: (index: number) => void;
}) {
  const drag = useRef<{ y: number; h: number; samples: { y: number; t: number }[] } | null>(null);
  const critical = reports.filter((report) => report.urgency >= 4 && report.status !== 'resuelto').length;
  const openEnough = height > 140;

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { y: event.clientY, h: height, samples: [{ y: event.clientY, t: performance.now() }] };
    onDragging(true);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current) return;
    current.samples.push({ y: event.clientY, t: performance.now() });
    current.samples = current.samples.slice(-6);
    const raw = current.h + (current.y - event.clientY);
    const [min, , max] = stops();
    let next = raw;
    if (raw < min) next = min - rubberband(min - raw, 220);
    if (raw > max) next = max + rubberband(raw - max, 220);
    onHeight(next);
  }

  function onPointerUp() {
    const current = drag.current;
    drag.current = null;
    onDragging(false);
    const points = stops();
    let velocity = 0;
    if (current && current.samples.length >= 2) {
      const first = current.samples[0];
      const last = current.samples[current.samples.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt > 0) velocity = (first.y - last.y) / dt;
    }
    const projected = height + project(velocity);
    const target = points.reduce((best, stop) => (Math.abs(stop - projected) < Math.abs(best - projected) ? stop : best));
    onHeight(target);
  }

  return (
    <section
      className="glass absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-[28px]"
      style={{
        boxSizing: 'content-box',
        height,
        transition: dragging ? 'none' : 'height 420ms cubic-bezier(0.32, 0.72, 0, 1)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <div
        className="shrink-0 cursor-grab touch-none px-4 pb-2 pt-2 active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/30" />
        <div className="flex items-center justify-between gap-3">
          <p className="text-[17px] font-semibold">
            {reports.length} {reports.length === 1 ? 'reporte' : 'reportes'} en esta zona
          </p>
          {critical > 0 && (
            <span className="shrink-0 rounded-full bg-[#d946ef]/20 px-2.5 py-1 text-[13px] font-semibold text-[#d946ef]">
              {critical} críticos
            </span>
          )}
        </div>
        {openEnough && (
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onToggleResolved}
            className="mt-2 text-[13px] font-medium text-[#0A84FF]"
          >
            {includeResolved ? 'Ocultar resueltos' : 'Mostrar resueltos'}
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-4">
        {reports.length === 0 ? (
          <p className="px-2 py-8 text-center text-[15px] text-secondary">
            No hay reportes en esta zona. Mueve el mapa o reporta un daño.
          </p>
        ) : (
          reports.map((report, index) => <ReportCard key={report.id} report={report} onOpen={() => onOpen(index)} />)
        )}
      </div>
    </section>
  );
}
