import { Router } from 'express';
import { requireAuthority } from '../auth.js';
import { getSupabase } from '../supabase.js';
import { clearZoneCache } from './zones.js';

export const reportsRouter = Router();

function validId(id) {
  return typeof id === 'string' && /^[0-9a-f-]{36}$/i.test(id);
}

reportsRouter.patch('/:id/status', requireAuthority, async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'Reporte inválido' });
    const status = req.body?.status;
    if (status !== 'en_revision' && status !== 'abierto') return res.status(400).json({ error: 'Estado inválido' });
    const patch = { status };
    if (status === 'en_revision') patch.reviewed_at = new Date().toISOString();
    const { data, error } = await getSupabase().from('reports').update(patch).eq('id', req.params.id).select('*').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Reporte no encontrado' });
    clearZoneCache();
    return res.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo cambiar el estado';
    return res.status(500).json({ error: message });
  }
});

reportsRouter.post('/:id/resolve', requireAuthority, async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'Reporte inválido' });
    const photo = req.body?.resolution_photo_url;
    const note = req.body?.resolution_note;
    if (!photo || typeof photo !== 'string') return res.status(400).json({ error: 'La foto de evidencia es obligatoria' });
    const { data, error } = await getSupabase()
      .from('reports')
      .update({
        status: 'resuelto',
        resolved_at: new Date().toISOString(),
        resolved_by: req.user.id,
        resolution_note: typeof note === 'string' ? note.slice(0, 1000) : null,
        resolution_photo_url: photo,
      })
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Reporte no encontrado' });
    clearZoneCache();
    return res.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo resolver el reporte';
    return res.status(500).json({ error: message });
  }
});
