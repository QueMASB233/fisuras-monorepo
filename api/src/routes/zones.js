import { Router } from 'express';
import { requireAuthority } from '../auth.js';
import { getSupabase } from '../supabase.js';

const cache = new Map();
export function clearZoneCache() {
  cache.clear();
}

export const zonesRouter = Router();

zonesRouter.get('/risk', requireAuthority, async (req, res) => {
  try {
    const cell = Number(req.query.cell ?? 0.05);
    const limit = Number(req.query.limit ?? 20);
    const key = `${cell}:${limit}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.ts < 20_000) return res.json(hit.data);

    const { data, error } = await getSupabase().rpc('get_risk_zones', {
      cell_deg: Number.isFinite(cell) ? cell : 0.05,
      max_zones: Number.isFinite(limit) ? limit : 20,
    });
    if (error) throw error;
    const rows = data ?? [];
    const max = Math.max(...rows.map((row) => Number(row.risk_score) || 0), 0.0001);
    const enriched = rows.map((row, index) => {
      const normalized = (Number(row.risk_score) || 0) / max;
      const critical = Number(row.critical_count) || 0;
      let risk_level = 'medio';
      if (index < Math.ceil(rows.length * 0.1) || critical >= 3) risk_level = 'critico';
      else if (normalized >= 0.45) risk_level = 'alto';
      return { ...row, risk_normalized: normalized, risk_level };
    });
    cache.set(key, { ts: Date.now(), data: enriched });
    return res.json(enriched);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo cargar el ranking';
    return res.status(500).json({ error: message });
  }
});
