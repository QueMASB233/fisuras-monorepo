import { getSupabase } from './supabase.js';

export async function requireAuthority(req, res, next) {
  try {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) return res.status(401).json({ error: 'No autorizado' });
    const supabase = getSupabase();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: 'Sesión inválida' });
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle();
    if (profileError) return res.status(500).json({ error: 'No se pudo verificar el rol' });
    if (profile?.role !== 'authority') return res.status(403).json({ error: 'Sin permisos' });
    req.user = { id: data.user.id, email: data.user.email ?? null };
    return next();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No autorizado';
    const status = message.startsWith('Faltan') ? 500 : 401;
    return res.status(status).json({ error: message });
  }
}
