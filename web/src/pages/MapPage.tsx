import { Camera, CircleHelp, Download, Files, LocateFixed, LogOut, Share, UserRound } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { LatLngBounds, Map as LeafletMap } from 'leaflet';
import { BaseMap } from '../components/map/BaseMap';
import { HeatLayer } from '../components/map/HeatLayer';
import { MapTapHandler } from '../components/map/MapTapHandler';
import { PulseDot, UserDot } from '../components/map/Markers';
import { ViewportSync } from '../components/map/ViewportSync';
import { ReportViewer } from '../components/reports/ReportViewer';
import { ReportsSheet } from '../components/reports/ReportsSheet';
import { Logo } from '../components/ui/Logo';
import { Sheet } from '../components/ui/Sheet';
import { useToast } from '../components/ui/Toast';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { useProfile } from '../hooks/useProfile';
import { useRealtimeReports } from '../hooks/useRealtimeReports';
import { useSession } from '../hooks/useSession';
import { getCurrentPosition } from '../lib/geo';
import { fetchReportsInBounds, fetchTotals } from '../lib/reports';
import type { Report } from '../types/db';

interface FlyState {
  flyTo?: { lat: number; lng: number };
  toast?: string;
}

export function MapPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { user, isAnonymous, signOut } = useSession();
  const { profile } = useProfile();
  const install = useInstallPrompt();
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [includeResolved, setIncludeResolved] = useState(false);
  const [sheetHeight, setSheetHeight] = useState(96);
  const [dragging, setDragging] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [totals, setTotals] = useState({ active: 0, critical: 0 });
  const [viewer, setViewer] = useState<{ reports: Report[]; index: number } | null>(null);
  const [menu, setMenu] = useState(false);
  const [iosHint, setIosHint] = useState(false);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [pulses, setPulses] = useState<{ id: string; lat: number; lng: number }[]>([]);
  const [bounds, setBounds] = useState<LatLngBounds | null>(null);
  const consumedNav = useRef<string | null>(null);

  const onMap = useCallback((next: LeafletMap) => setMap(next), []);
  const onHeatError = useCallback(() => toast('No se pudo cargar el calor. Revisa la conexión.'), [toast]);

  const loadBounds = useCallback(
    async (next: LatLngBounds) => {
      try {
        const rows = await fetchReportsInBounds(next.getSouth(), next.getWest(), next.getNorth(), next.getEast(), includeResolved);
        setReports(rows);
      } catch {
        toast('No se pudo actualizar la zona');
      }
    },
    [includeResolved, toast],
  );

  useEffect(() => {
    if (bounds) void loadBounds(bounds);
  }, [bounds, loadBounds]);

  const reload = useCallback(() => {
    setRefreshKey((value) => value + 1);
    if (bounds) void loadBounds(bounds);
    void fetchTotals().then(setTotals).catch(() => undefined);
  }, [bounds, loadBounds]);

  useEffect(() => {
    void fetchTotals().then(setTotals).catch(() => undefined);
  }, []);

  useRealtimeReports({
    onInsert: (report) => {
      toast(`Nuevo reporte en ${report.canton || 'Ecuador'}`);
      setPulses((current) => [...current, { id: report.id, lat: report.lat, lng: report.lng }]);
      window.setTimeout(() => {
        setPulses((current) => current.filter((item) => item.id !== report.id));
      }, 5000);
    },
    onRefresh: reload,
  });

  useEffect(() => {
    if (!map) return;
    const state = location.state as FlyState | null;
    if (!state?.flyTo && !state?.toast) return;
    const key = `${state.toast ?? ''}:${state.flyTo?.lat ?? ''}:${state.flyTo?.lng ?? ''}`;
    if (consumedNav.current === key) return;
    consumedNav.current = key;
    if (state.toast) toast(state.toast);
    if (state.flyTo) map.flyTo([state.flyTo.lat, state.flyTo.lng], 15, { duration: 0.8 });
    navigate('/', { replace: true, state: null });
  }, [map, location.state, navigate, toast]);

  const onOpenNear = useCallback((list: Report[]) => setViewer({ reports: list, index: 0 }), []);
  const onBounds = useCallback((next: LatLngBounds) => setBounds(next), []);

  async function locate() {
    try {
      const position = await getCurrentPosition();
      const next = { lat: position.coords.latitude, lng: position.coords.longitude };
      setMe(next);
      map?.flyTo([next.lat, next.lng], 14, { duration: 0.8 });
    } catch {
      toast('Activa la ubicación para centrar el mapa');
    }
  }

  const initial = (profile?.display_name || user?.email || 'F').trim().charAt(0).toUpperCase();

  return (
    <div className="fixed inset-0 isolate bg-black text-white" style={{ ['--sheet-offset' as string]: `${sheetHeight}px` }}>
      <div className="absolute inset-0 z-0 overflow-hidden">
        <BaseMap onMap={onMap}>
          <HeatLayer refreshKey={refreshKey} onError={onHeatError} />
          <MapTapHandler onOpen={onOpenNear} />
          <ViewportSync onBounds={onBounds} />
          {me && <UserDot lat={me.lat} lng={me.lng} />}
          {pulses.map((pulse) => (
            <PulseDot key={pulse.id} lat={pulse.lat} lng={pulse.lng} />
          ))}
        </BaseMap>
      </div>

      <header
        className="pointer-events-none absolute inset-x-0 top-0 z-20 px-4"
        style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}
      >
        <div className="glass pointer-events-auto mx-auto flex h-14 max-w-xl items-center gap-2.5 rounded-full pl-2 pr-1.5">
          <Logo size={36} />
          <span className="text-[17px] font-semibold tracking-[-0.02em]">Fisura</span>
          <span className="ml-auto truncate rounded-full bg-white/10 px-3 py-1.5 text-[13px] font-medium tabular-nums">
            {totals.active} activos · <span className="text-[#FF453A]">{totals.critical} críticos</span>
          </span>
          <button
            type="button"
            aria-label={isAnonymous ? 'Cuenta y opciones' : 'Tu cuenta'}
            onClick={() => setMenu(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform duration-150 ease-out active:scale-[0.94]"
          >
            {isAnonymous ? (
              <UserRound size={22} strokeWidth={1.75} />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0A84FF] text-[15px] font-semibold">{initial}</span>
            )}
          </button>
        </div>
      </header>

      <div className="absolute right-4 z-20 flex flex-col gap-3" style={{ top: 'calc(max(12px, env(safe-area-inset-top)) + 76px)' }}>
        <button type="button" aria-label="Mi ubicación" onClick={() => void locate()} className="glass flex h-11 w-11 items-center justify-center rounded-full active:scale-[0.97]">
          <LocateFixed size={20} strokeWidth={1.75} />
        </button>
        {!install.standalone && (install.canInstall || install.showIosHint) && (
          <button
            type="button"
            aria-label="Instalar app"
            onClick={() => {
              if (install.canInstall) void install.promptInstall();
              else setIosHint(true);
            }}
            className="glass flex h-11 w-11 items-center justify-center rounded-full active:scale-[0.97]"
          >
            <Download size={20} strokeWidth={1.75} />
          </button>
        )}
      </div>

      <Link
        to="/reportar"
        className="absolute left-1/2 z-40 flex h-[52px] -translate-x-1/2 items-center gap-2 rounded-full bg-[#0A84FF] px-6 text-[17px] font-semibold text-white shadow-glass active:scale-[0.97]"
        style={{
          bottom: `calc(${sheetHeight}px + env(safe-area-inset-bottom) + 16px)`,
          transition: dragging ? 'none' : 'bottom 420ms cubic-bezier(0.32, 0.72, 0, 1)',
        }}
      >
        <Camera size={20} strokeWidth={1.75} />
        Reportar daño
      </Link>

      <ReportsSheet
        reports={reports}
        height={sheetHeight}
        dragging={dragging}
        includeResolved={includeResolved}
        onHeight={setSheetHeight}
        onDragging={setDragging}
        onToggleResolved={() => setIncludeResolved((value) => !value)}
        onOpen={(index) => setViewer({ reports, index })}
      />

      {viewer && <ReportViewer reports={viewer.reports} startIndex={viewer.index} onClose={() => setViewer(null)} />}

      <Sheet open={menu} onClose={() => setMenu(false)}>
        {isAnonymous && (
          <MenuRow icon={<UserRound size={20} strokeWidth={1.75} />} label="Crear cuenta o iniciar sesión" onClick={() => navigate('/cuenta?tab=registro')} />
        )}
        <MenuRow icon={<Files size={20} strokeWidth={1.75} />} label="Mis reportes" onClick={() => navigate('/mis-reportes')} />
        <MenuRow icon={<CircleHelp size={20} strokeWidth={1.75} />} label="¿Cómo funciona?" onClick={() => navigate('/bienvenida?replay=1')} />
        <MenuRow icon={<LogOut size={20} strokeWidth={1.75} />} label="Cerrar sesión" danger onClick={() => void signOut()} />
      </Sheet>

      <Sheet open={iosHint} onClose={() => setIosHint(false)}>
        <div className="px-2 pb-4 pt-2 text-center">
          <Share className="mx-auto" size={28} strokeWidth={1.75} />
          <h2 className="mt-3 text-[22px] font-semibold tracking-[-0.02em]">Agregar a inicio</h2>
          <p className="mt-2 text-[17px] text-secondary">En Safari, toca Compartir y luego Agregar a inicio.</p>
        </div>
      </Sheet>
    </div>
  );
}

function MenuRow({
  icon,
  label,
  onClick,
  danger = false,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-14 w-full items-center gap-3 border-b border-separator text-left text-[17px] last:border-0 ${danger ? 'text-[#FF453A]' : ''}`}
    >
      {icon}
      {label}
    </button>
  );
}
