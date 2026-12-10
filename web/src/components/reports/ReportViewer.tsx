import { Check, Eye, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { haptic, timeAgo } from '../../lib/format';
import { urgencyMeta } from '../../lib/constants';
import { supabase } from '../../lib/supabase';
import type { Report } from '../../types/db';
import { useSession } from '../../hooks/useSession';
import { useToast } from '../ui/Toast';
import { EmergencyBanner } from '../ui/EmergencyBanner';
import { CategoryIcon } from '../report/CategoryIcon';

export function ReportViewer({
  reports,
  startIndex,
  onClose,
}: {
  reports: Report[];
  startIndex: number;
  onClose: () => void;
}) {
  const { user } = useSession();
  const toast = useToast();
  const [index, setIndex] = useState(startIndex);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [after, setAfter] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pop, setPop] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [mine, setMine] = useState<Set<string>>(new Set());
  const reduced = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const elapsed = useRef(0);
  const origin = useRef<{ x: number; y: number; t: number; hold: boolean } | null>(null);
  const holdTimer = useRef<number | undefined>(undefined);
  const indexRef = useRef(index);
  indexRef.current = index;
  const report = reports[index];

  useEffect(() => {
    const next: Record<string, number> = {};
    reports.forEach((item) => {
      next[item.id] = item.confirmations_count;
    });
    setCounts(next);
  }, [reports]);

  useEffect(() => {
    if (!user) return;
    const ids = reports.map((item) => item.id);
    if (ids.length === 0) return;
    void supabase
      .from('report_confirmations')
      .select('report_id')
      .eq('user_id', user.id)
      .in('report_id', ids)
      .then(({ data }) => {
        const rows = Array.isArray(data) ? data : [];
        setMine(new Set(rows.map((row) => String((row as { report_id: string }).report_id))));
      });
  }, [reports, user]);

  useEffect(() => {
    elapsed.current = 0;
    setProgress(0);
    setAfter(false);
    setFailed(false);
    setPop(false);
  }, [index]);

  useEffect(() => {
    if (paused || reduced.current || !report) return;
    const started = performance.now() - elapsed.current;
    let frame = 0;
    const tick = (now: number) => {
      const value = Math.min(1, (now - started) / 6000);
      setProgress(value);
      if (value >= 1) {
        elapsed.current = 0;
        if (indexRef.current < reports.length - 1) setIndex(indexRef.current + 1);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      elapsed.current = Math.min(6000, performance.now() - started);
      cancelAnimationFrame(frame);
    };
  }, [paused, index, report, reports.length]);

  useEffect(() => {
    const next = reports[index + 1];
    if (!next?.photo_urls[0]) return;
    const image = new Image();
    image.src = next.photo_urls[0];
  }, [index, reports]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') setIndex((value) => Math.min(reports.length - 1, value + 1));
      if (event.key === 'ArrowLeft') setIndex((value) => Math.max(0, value - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, reports.length]);

  if (!report) return null;

  const meta = urgencyMeta(report.urgency);
  const own = Boolean(user && report.user_id === user.id);
  const confirmed = mine.has(report.id);
  const before = report.photo_urls[0];
  const src = after && report.resolution_photo_url ? report.resolution_photo_url : before;
  const who = report.reporter_name ? `Reportado por ${report.reporter_name}` : 'Reportado por un ciudadano';

  function go(direction: number) {
    setIndex((value) => {
      const next = value + direction;
      if (next < 0 || next >= reports.length) return value;
      return next;
    });
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    if (target.closest('[data-nodrag]')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    origin.current = { x: event.clientX, y: event.clientY, t: performance.now(), hold: false };
    holdTimer.current = window.setTimeout(() => {
      if (!origin.current) return;
      origin.current.hold = true;
      setPaused(true);
    }, 160);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!origin.current) return;
    const dx = event.clientX - origin.current.x;
    const dy = event.clientY - origin.current.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) window.clearTimeout(holdTimer.current);
    if (dy > 0) setDragY(dy);
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    window.clearTimeout(holdTimer.current);
    const start = origin.current;
    origin.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const dt = performance.now() - start.t;
    if (start.hold) {
      setPaused(false);
      setDragY(0);
      return;
    }
    if (dy > 90 && Math.abs(dx) < 80) {
      onClose();
      return;
    }
    setDragY(0);
    if (Math.abs(dx) < 14 && Math.abs(dy) < 14 && dt < 280) {
      if (event.clientX < window.innerWidth / 2) go(-1);
      else go(1);
    }
  }

  async function confirm() {
    if (!user || own || confirmed) return;
    haptic();
    setPop(true);
    setMine((current) => new Set(current).add(report.id));
    setCounts((current) => ({ ...current, [report.id]: (current[report.id] ?? 0) + 1 }));
    const { error } = await supabase.from('report_confirmations').insert({ report_id: report.id });
    if (error && error.code !== '23505') {
      setMine((current) => {
        const next = new Set(current);
        next.delete(report.id);
        return next;
      });
      setCounts((current) => ({ ...current, [report.id]: Math.max(0, (current[report.id] ?? 1) - 1) }));
      toast('No se pudo confirmar');
    }
  }

  return (
    <div className="fixed inset-0 z-[55] bg-black" role="dialog" aria-modal="true" aria-label={report.title}>
      <div
        className="relative h-full w-full"
        style={{
          transform: `translateY(${dragY}px)`,
          transition: dragY === 0 ? 'transform 320ms cubic-bezier(0.32, 0.72, 0, 1)' : 'none',
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {src && !failed ? (
          <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" onError={() => setFailed(true)} />
        ) : (
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ background: `linear-gradient(165deg, ${meta.color}, #050505 70%)` }}
          >
            <CategoryIcon category={report.category} size={72} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-black via-black/75 to-transparent" />
        <div className="absolute inset-x-3 z-10 flex gap-1" style={{ top: 'max(10px, env(safe-area-inset-top))' }}>
          {reports.map((item, itemIndex) => (
            <span key={item.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <span
                className="block h-full bg-white"
                style={{
                  width: reduced.current
                    ? itemIndex <= index
                      ? '100%'
                      : '0%'
                    : itemIndex < index
                      ? '100%'
                      : itemIndex === index
                        ? `${progress * 100}%`
                        : '0%',
                }}
              />
            </span>
          ))}
        </div>
        <button
          type="button"
          data-nodrag
          aria-label="Cerrar"
          onClick={onClose}
          className="absolute right-4 z-20 flex h-11 w-11 items-center justify-center rounded-full glass"
          style={{ top: 'calc(max(10px, env(safe-area-inset-top)) + 16px)' }}
        >
          <X size={20} strokeWidth={1.75} />
        </button>
        {report.urgency === 5 && (
          <div className="absolute inset-x-0 z-10" style={{ top: 'calc(max(10px, env(safe-area-inset-top)) + 18px)' }}>
            <div data-nodrag className="mx-16">
              <EmergencyBanner compact />
            </div>
          </div>
        )}
        <div
          className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 px-5"
          style={{ paddingBottom: 'max(28px, env(safe-area-inset-bottom))' }}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold"
                style={{ background: `${meta.color}33`, color: meta.color }}
              >
                <span className={report.urgency === 5 ? 'critical-pulse h-1.5 w-1.5 rounded-full' : 'h-1.5 w-1.5 rounded-full'} style={{ background: meta.color }} />
                {meta.label}
              </span>
              {report.status === 'resuelto' && (
                <button
                  type="button"
                  data-nodrag
                  onClick={() => setAfter((value) => !value)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#22c55e]/20 px-2.5 py-1 text-[13px] font-semibold text-[#22c55e]"
                >
                  <Check size={14} strokeWidth={1.75} />
                  Resuelto · {after ? 'Después' : 'Antes'}
                </button>
              )}
            </div>
            <h2 className="mt-3 text-[28px] font-semibold leading-[1.1] tracking-[-0.02em]">{report.title}</h2>
            <p className="mt-2 text-[13px] tracking-[0.01em] text-secondary">
              {[report.canton || report.province || 'Ecuador', timeAgo(report.created_at), who].join(' · ')}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-center gap-1">
            {!own && (
              <button
                type="button"
                data-nodrag
                aria-label="Yo también lo vi"
                onClick={() => void confirm()}
                className={`flex h-[52px] w-[52px] items-center justify-center rounded-full ${pop ? 'eye-pop' : ''} ${confirmed ? 'bg-[#0A84FF] text-white' : 'glass'}`}
              >
                <Eye size={24} strokeWidth={1.75} fill={confirmed ? 'currentColor' : 'none'} />
              </button>
            )}
            <span className="text-[13px] text-secondary">{counts[report.id] ?? report.confirmations_count}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
