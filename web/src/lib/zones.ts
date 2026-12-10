import type { RiskLevel, RiskZone } from '../types/db';

export function enrichZones(rows: unknown[]): RiskZone[] {
  const parsed = rows
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
    .map((row) => ({
      zone_lat: Number(row.zone_lat),
      zone_lng: Number(row.zone_lng),
      risk_score: Number(row.risk_score) || 0,
      report_count: Number(row.report_count) || 0,
      critical_count: Number(row.critical_count) || 0,
      max_urgency: Number(row.max_urgency) || 0,
      canton: typeof row.canton === 'string' ? row.canton : null,
      province: typeof row.province === 'string' ? row.province : null,
      cover_photo: typeof row.cover_photo === 'string' ? row.cover_photo : null,
      report_ids: Array.isArray(row.report_ids) ? row.report_ids.map((id) => String(id)) : [],
    }));
  const max = Math.max(...parsed.map((row) => row.risk_score), 0.0001);
  return parsed.map((row, index) => {
    const risk_normalized = row.risk_score / max;
    let risk_level: RiskLevel = 'medio';
    if (index < Math.ceil(parsed.length * 0.1) || row.critical_count >= 3) risk_level = 'critico';
    else if (risk_normalized >= 0.45) risk_level = 'alto';
    return { ...row, risk_normalized, risk_level };
  });
}
