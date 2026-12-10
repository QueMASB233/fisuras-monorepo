import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { PhotoThumb } from '../components/report/PhotoThumb';
import { ReportViewer } from '../components/reports/ReportViewer';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LaunchScreen } from '../components/ui/Logo';
import { useSession } from '../hooks/useSession';
import { statusLabel, urgencyMeta } from '../lib/constants';
import { timeAgo } from '../lib/format';
import { fetchMyReports } from '../lib/reports';
import { supabase } from '../lib/supabase';
import type { Report } from '../types/db';

export function MyReportsPage() {
  const { user, isAnonymous, loading } = useSession();
  const navigate = useNavigate();
  const [reports, setReports] = useState<Report[]>([]);
  const [viewer, setViewer] = useState<number | null>(null);

  useEffect(() => {
    if (!user || isAnonymous) return;
    let alive = true;
    const load = async () => {
      try {
        const rows = await fetchMyReports(user.id);
        if (alive) setReports(rows);
      } catch {
        /* la lista vacía muestra el estado */
      }
    };
    void load();
    const channel = supabase
      .channel(`my-reports-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports', filter: `user_id=eq.${user.id}` }, () => {
        void load();
      })
      .subscribe();
    return () => {
      alive = false;
      void supabase.removeChannel(channel);
    };
  }, [user, isAnonymous]);

  if (loading) return <LaunchScreen />;
  if (!user || isAnonymous) return <Navigate to="/cuenta" replace />;

  return (
    <div className="min-h-dvh bg-black px-5 text-white" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
      <button type="button" onClick={() => navigate('/')} className="inline-flex h-11 items-center gap-1 text-[17px] text-[#0A84FF]">
        <ChevronLeft size={22} strokeWidth={1.75} />
        Mapa
      </button>
      <h1 className="mt-2 text-[34px] font-semibold leading-[1.05] tracking-[-0.022em]">Mis reportes</h1>
      {reports.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="text-[17px] text-secondary">Todavía no has reportado daños.</p>
          <div className="mx-auto mt-6 max-w-xs">
            <Button onClick={() => navigate('/reportar')}>Reportar daño</Button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-3 pb-10">
          {reports.map((report, index) => {
            const meta = urgencyMeta(report.urgency);
            const statusColor = report.status === 'resuelto' ? '#22c55e' : report.status === 'en_revision' ? '#0A84FF' : 'rgba(235,235,245,0.6)';
            return (
              <button
                key={report.id}
                type="button"
                onClick={() => setViewer(index)}
                className="w-full rounded-[20px] bg-[#1c1c1e] p-3 text-left"
              >
                <div className="flex gap-3">
                  <PhotoThumb src={report.photo_urls[0]} category={report.category} urgency={report.urgency} className="h-16 w-16 shrink-0 rounded-2xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-semibold">{report.title}</span>
                    <span className="mt-1 flex flex-wrap gap-2">
                      <Badge color={meta.color} pulse={report.urgency === 5}>{meta.label}</Badge>
                      <Badge color={statusColor}>{statusLabel(report.status)}</Badge>
                    </span>
                    <span className="mt-1 block text-[13px] text-secondary">
                      {timeAgo(report.created_at)} · {report.confirmations_count} confirmaciones
                    </span>
                  </span>
                </div>
                {report.status === 'resuelto' && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <figure>
                      <PhotoThumb src={report.photo_urls[0]} category={report.category} urgency={report.urgency} className="aspect-[4/3] w-full rounded-2xl" />
                      <figcaption className="mt-1 text-[13px] text-secondary">Antes</figcaption>
                    </figure>
                    <figure>
                      <PhotoThumb src={report.resolution_photo_url} category={report.category} urgency={report.urgency} className="aspect-[4/3] w-full rounded-2xl" />
                      <figcaption className="mt-1 text-[13px] text-secondary">Después</figcaption>
                    </figure>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
      {viewer !== null && <ReportViewer reports={reports} startIndex={viewer} onClose={() => setViewer(null)} />}
    </div>
  );
}
