import { Router } from 'express';
import { requireAuthority } from '../auth.js';
import { getSupabase } from '../supabase.js';

export const statsRouter = Router();

function weight(row) {
  if (row.status === 'resuelto') return 0;
  const ageDays = (Date.now() - new Date(row.created_at).getTime()) / 86_400_000;
  return row.urgency * (1 + Math.log(1 + Math.max(row.confirmations_count || 0, 0))) * 0.5 ** (ageDays / 7);
}

statsRouter.get('/', requireAuthority, async (_req, res) => {
  try {
    const { data, error } = await getSupabase()
      .from('reports')
      .select('status, urgency, province, confirmations_count, created_at, resolved_at')
      .limit(5000);
    if (error) throw error;
    const rows = data ?? [];
    const week = Date.now() - 7 * 86_400_000;
    const open = rows.filter((row) => row.status !== 'resuelto');
    const byProvince = new Map();
    for (const row of open) {
      const name = row.province || 'Sin provincia';
      byProvince.set(name, (byProvince.get(name) || 0) + weight(row));
    }
    const provincias = [...byProvince.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([province, score]) => ({ province, score }));
    return res.json({
      abiertos: rows.filter((row) => row.status === 'abierto').length,
      criticos_abiertos: open.filter((row) => row.urgency >= 4).length,
      en_revision: rows.filter((row) => row.status === 'en_revision').length,
      resueltos_7d: rows.filter((row) => row.status === 'resuelto' && row.resolved_at && new Date(row.resolved_at).getTime() >= week).length,
      provincia_mas_afectada: provincias[0]?.province ?? null,
      provincias,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudieron cargar las cifras';
    return res.status(500).json({ error: message });
  }
});
