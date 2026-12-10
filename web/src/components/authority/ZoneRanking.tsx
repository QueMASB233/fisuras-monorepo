import type { RiskZone } from '../../types/db';

const COLORS = { critico: '#d946ef', alto: '#ef4444', medio: '#f97316' };

export function ZoneRanking({
  zones,
  selected,
  onSelect,
}: {
  zones: RiskZone[];
  selected: string | null;
  onSelect: (zone: RiskZone) => void;
}) {
  return (
    <div className="px-4">
      <h2 className="mb-3 text-[22px] font-semibold tracking-[-0.02em]">Zonas en peligro</h2>
      <div className="space-y-2">
        {zones.length === 0 && <p className="text-[15px] text-secondary">Todavía no hay zonas con reportes abiertos.</p>}
        {zones.map((zone, index) => {
          const key = `${zone.zone_lat},${zone.zone_lng}`;
          const active = selected === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(zone)}
              className="w-full rounded-[20px] bg-[#1c1c1e] p-3 text-left transition-transform duration-150 active:scale-[0.98]"
              style={{ boxShadow: active ? 'inset 0 0 0 2px #0A84FF' : undefined }}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[17px] font-semibold">
                  {index + 1}. {zone.canton || 'Zona'} <span className="font-normal text-secondary">{zone.province}</span>
                </span>
                <span className="text-[13px] text-secondary">{zone.report_count} reportes</span>
              </div>
              {index < 3 && <p className="mt-1 text-[13px] font-semibold text-[#d946ef]">Prioridad máxima</p>}
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(6, Math.round(zone.risk_normalized * 100))}%`, background: COLORS[zone.risk_level] }}
                />
              </div>
              <p className="mt-2 text-[13px] text-secondary">{zone.critical_count} críticos</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
