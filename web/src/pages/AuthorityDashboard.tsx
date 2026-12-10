import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import clsx from 'clsx';
import type { Map as LeafletMap } from 'leaflet';
import { ReportDrawer } from '../components/authority/ReportDrawer';
import { ReportTable } from '../components/authority/ReportTable';
import { ResolveDialog } from '../components/authority/ResolveDialog';
import { StatsBar } from '../components/authority/StatsBar';
import { ZoneRanking } from '../components/authority/ZoneRanking';
import { BaseMap } from '../components/map/BaseMap';
import { HeatLayer } from '../components/map/HeatLayer';
import { MapTapHandler } from '../components/map/MapTapHandler';
import { ReportViewer } from '../components/reports/ReportViewer';
import { LaunchScreen, Logo } from '../components/ui/Logo';
import { useToast } from '../components/ui/Toast';
import { useProfile } from '../hooks/useProfile';
import { useRealtimeReports } from '../hooks/useRealtimeReports';
import { useSession } from '../hooks/useSession';
import { apiFetch, withTimeout } from '../lib/api';
import { compressImage } from '../lib/image';
import { fetchAllReports } from '../lib/reports';
import { reportWeight } from '../lib/score';
import { supabase } from '../lib/supabase';
import { enrichZones } from '../lib/zones';
import type { Report, ReportStatus, RiskZone, Stats } from '../types/db';

type Tab = 'mapa' | 'zonas' | 'reportes';

export function AuthorityDashboard() {
  const { session, loading, signOut, user } = useSession();
  const { isAuthority, loading: profileLoading } = useProfile();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('zonas');
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [zones, setZones] = useState<RiskZone[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [zoneIds, setZoneIds] = useState<string[] | null>(null);
  const [status, setStatus] = useState<ReportStatus | 'todos'>('todos');
  const [minUrgency, setMinUrgency] = useState(1);
  const [province, setProvince] = useState('');
  const [active, setActive] = useState<Report | null>(null);
  const [resolving, setResolving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [highlight, setHighlight] = useState<Set<string>>(new Set());
  const [viewer, setViewer] = useState<Report[] | null>(null);
  const [heatKey, setHeatKey] = useState(0);
  const [tick, setTick] = useState(0);
  const onMap = useCallback((next: LeafletMap) => setMap(next), []);
  const onOpenNear = useCallback((list: Report[]) => setViewer(list), []);

  useEffect(() => {
    if (!session || !isAuthority) return;
    let alive = true;
    const load = async () => {
      try {
        const [nextStats, nextZones] = await Promise.all([
          apiFetch<Stats>('/stats'),
          apiFetch<unknown[]>('/zones/risk?cell=0.02&limit=25'),
        ]);
        if (!alive) return;
        setStats(nextStats);
        setZones(enrichZones(nextZones));
      } catch {
        if (!alive) return;
        try {
          const { data, error } = await supabase.rpc('get_risk_zones', { cell_deg: 0.02, max_zones: 25 });
          if (error) throw error;
          const rows = await fetchAllReports();
          if (!alive) return;
          setZones(enrichZones(Array.isArray(data) ? data : []));
          setStats(statsFromReports(rows));
          setReports(rows);
          return;
        } catch {
          toast('No se pudo cargar el ranking');
        }
      }
      try {
        const rows = await fetchAllReports();
        if (alive) setReports(rows);
      } catch {
        if (alive) toast('No se pudieron cargar los reportes');
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, [session, isAuthority, tick, toast]);

  useRealtimeReports({
    onInsert: (report) => {
      if (report.urgency >= 4) {
        toast(`Nuevo reporte crítico en ${report.canton || 'Ecuador'}`);
        setHighlight((current) => new Set(current).add(report.id));
        window.setTimeout(() => {
          setHighlight((current) => {
            const next = new Set(current);
            next.delete(report.id);
            return next;
          });
        }, 8000);
      }
    },
    onRefresh: () => {
      setHeatKey((value) => value + 1);
      setTick((value) => value + 1);
    },
  });

  useEffect(() => {
    const timer = window.setTimeout(() => map?.invalidateSize(), 80);
    return () => window.clearTimeout(timer);
  }, [map, tab]);

  const provinces = useMemo(
    () => [...new Set(reports.map((report) => report.province).filter((item): item is string => Boolean(item)))].sort(),
    [reports],
  );

  const visible = useMemo(() => {
    return reports.filter((report) => {
      if (zoneIds && !zoneIds.includes(report.id)) return false;
      if (status !== 'todos' && report.status !== status) return false;
      if (report.urgency < minUrgency) return false;
      if (province && report.province !== province) return false;
      return true;
    });
  }, [reports, zoneIds, status, minUrgency, province]);

  async function markReview() {
    if (!active) return;
    setBusy(true);
    try {
      await withTimeout(apiFetch(`/reports/${active.id}/status`, { method: 'PATCH', body: { status: 'en_revision' } }), 6000);
    } catch {
      const { error } = await supabase
        .from('reports')
        .update({ status: 'en_revision', reviewed_at: new Date().toISOString() })
        .eq('id', active.id);
      if (error) {
        toast('No se pudo actualizar el estado');
        setBusy(false);
        return;
      }
    }
    setActive({ ...active, status: 'en_revision' });
    setTick((value) => value + 1);
    setBusy(false);
    toast('Marcado en revisión');
  }

  async function resolve(file: File, note: string) {
    if (!active || !user) return;
    setBusy(true);
    try {
      const compressed = await compressImage(file);
      const path = `${active.id}/${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage.from('resolution-photos').upload(path, compressed, {
        contentType: 'image/jpeg',
        upsert: false,
      });
      if (uploadError) throw new Error('No se pudo subir la evidencia');
      const url = supabase.storage.from('resolution-photos').getPublicUrl(path).data.publicUrl;
      const patch = {
        status: 'resuelto' as const,
        resolved_at: new Date().toISOString(),
        resolved_by: user.id,
        resolution_note: note,
        resolution_photo_url: url,
      };
      try {
        await withTimeout(
          apiFetch(`/reports/${active.id}/resolve`, {
            method: 'POST',
            body: { resolution_photo_url: url, resolution_note: note },
          }),
          6000,
        );
      } catch {
        const { error } = await supabase.from('reports').update(patch).eq('id', active.id);
        if (error) throw new Error(error.message);
      }
      toast('Reporte resuelto');
      setResolving(false);
      setActive({ ...active, ...patch });
      setHeatKey((value) => value + 1);
      setTick((value) => value + 1);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo resolver');
    } finally {
      setBusy(false);
    }
  }

  if (loading || profileLoading) return <LaunchScreen />;
  if (!session || !isAuthority) return <Navigate to="/autoridad/login" replace />;

  const showZones = tab === 'zonas';
  const showReports = tab === 'reportes';

  return (
    <div className="h-dvh bg-black text-white lg:grid lg:grid-cols-[minmax(360px,440px)_1fr]">
      <section className={clsx('flex h-dvh min-h-0 flex-col', tab === 'mapa' && 'max-lg:hidden')}>
        <header className="flex items-center justify-between px-4 pb-3" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
          <div className="flex items-center gap-3">
            <Logo size={36} />
            <div>
              <div className="text-[13px] text-secondary">Fisura</div>
              <h1 className="text-[28px] font-semibold leading-none tracking-[-0.02em]">Autoridad</h1>
            </div>
          </div>
          <button type="button" onClick={() => void signOut()} className="text-[17px] font-medium text-[#0A84FF]">
            Salir
          </button>
        </header>
        <div className="mb-3 grid grid-cols-3 gap-1 px-4 lg:hidden">
          {(['mapa', 'zonas', 'reportes'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={clsx('h-9 rounded-full text-[13px] font-semibold', tab === item ? 'bg-[#0A84FF]' : 'bg-[#2c2c2e]')}
            >
              {item === 'mapa' ? 'Mapa' : item === 'zonas' ? 'Zonas' : 'Reportes'}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pb-8">
          <StatsBar stats={stats} />
          {zoneIds && (
            <button
              type="button"
              className="mx-4 mb-3 text-[13px] font-semibold text-[#0A84FF]"
              onClick={() => {
                setZoneIds(null);
                setSelectedZone(null);
              }}
            >
              Ver todos los reportes
            </button>
          )}
          <div className={clsx(!showZones && 'max-lg:hidden')}>
            <ZoneRanking
              zones={zones}
              selected={selectedZone}
              onSelect={(zone) => {
                const key = `${zone.zone_lat},${zone.zone_lng}`;
                setSelectedZone(key);
                setZoneIds(zone.report_ids);
                map?.flyTo([zone.zone_lat, zone.zone_lng], 14, { duration: 0.8 });
                if (window.innerWidth < 1024) setTab('reportes');
              }}
            />
          </div>
          <div className={clsx(!showReports && 'max-lg:hidden')}>
            <ReportTable
              reports={visible}
              highlight={highlight}
              status={status}
              minUrgency={minUrgency}
              province={province}
              provinces={provinces}
              onStatus={setStatus}
              onUrgency={setMinUrgency}
              onProvince={setProvince}
              onOpen={setActive}
            />
          </div>
        </div>
      </section>

      <section className={clsx('relative isolate h-dvh min-h-0 overflow-hidden', tab !== 'mapa' && 'max-lg:hidden')}>
        <div className="absolute inset-0 z-0 overflow-hidden">
          <BaseMap onMap={onMap}>
            <HeatLayer refreshKey={heatKey} />
            <MapTapHandler onOpen={onOpenNear} />
          </BaseMap>
        </div>
        <div className="absolute inset-x-0 top-0 z-20 flex justify-end p-4 lg:hidden" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
          <button type="button" onClick={() => setTab('zonas')} className="glass rounded-full px-4 py-2 text-[15px] font-semibold">
            Zonas
          </button>
        </div>
      </section>

      <ReportDrawer
        key={active?.id ?? 'ninguno'}
        report={active}
        busy={busy}
        onClose={() => setActive(null)}
        onReview={() => void markReview()}
        onResolve={() => setResolving(true)}
      />
      <ResolveDialog
        key={`${active?.id ?? 'ninguno'}-${resolving ? 'abierto' : 'cerrado'}`}
        open={resolving}
        busy={busy}
        onClose={() => setResolving(false)}
        onSubmit={(file, note) => void resolve(file, note)}
      />
      {viewer && <ReportViewer reports={viewer} startIndex={0} onClose={() => setViewer(null)} />}
    </div>
  );
}

function statsFromReports(rows: Report[]): Stats {
  const week = Date.now() - 7 * 86_400_000;
  const open = rows.filter((report) => report.status !== 'resuelto');
  const byProvince = new Map<string, number>();
  open.forEach((report) => {
    const name = report.province || 'Sin provincia';
    byProvince.set(name, (byProvince.get(name) ?? 0) + reportWeight(report));
  });
  const provincias = [...byProvince.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, score]) => ({ province: name, score }));
  return {
    abiertos: rows.filter((report) => report.status === 'abierto').length,
    criticos_abiertos: open.filter((report) => report.urgency >= 4).length,
    en_revision: rows.filter((report) => report.status === 'en_revision').length,
    resueltos_7d: rows.filter(
      (report) => report.status === 'resuelto' && report.resolved_at && new Date(report.resolved_at).getTime() >= week,
    ).length,
    provincia_mas_afectada: provincias[0]?.province ?? null,
    provincias,
  };
}
