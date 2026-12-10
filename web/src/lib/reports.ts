import type { HeatPoint, Report } from '../types/db';
import { radiusForZoom } from './geo';
import { reportWeight } from './score';
import { supabase } from './supabase';

function asReports(data: unknown): Report[] {
  return Array.isArray(data) ? (data as Report[]) : [];
}

export async function fetchHeatmap(): Promise<HeatPoint[]> {
  const { data, error } = await supabase.rpc('get_heatmap_points');
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as HeatPoint[]) : [];
}

export async function fetchReportsNear(lat: number, lng: number, radius: number): Promise<Report[]> {
  const { data, error } = await supabase.rpc('get_reports_near', {
    p_lat: lat,
    p_lng: lng,
    p_radius_m: radius,
    p_limit: 15,
  });
  if (error) throw new Error(error.message);
  return asReports(data);
}

export { radiusForZoom };

export async function fetchReportsInBounds(
  south: number,
  west: number,
  north: number,
  east: number,
  includeResolved: boolean,
): Promise<Report[]> {
  let query = supabase
    .from('reports')
    .select('*')
    .gte('lat', south)
    .lte('lat', north)
    .gte('lng', west)
    .lte('lng', east)
    .limit(100);
  if (!includeResolved) query = query.neq('status', 'resuelto');
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return asReports(data).sort((a, b) => reportWeight(b) - reportWeight(a));
}

export async function fetchTotals(): Promise<{ active: number; critical: number }> {
  const activeQuery = supabase.from('reports').select('*', { count: 'exact', head: true }).neq('status', 'resuelto');
  const criticalQuery = supabase
    .from('reports')
    .select('*', { count: 'exact', head: true })
    .neq('status', 'resuelto')
    .gte('urgency', 4);
  const [active, critical] = await Promise.all([activeQuery, criticalQuery]);
  return { active: active.count ?? 0, critical: critical.count ?? 0 };
}

export async function fetchMyReports(userId: string): Promise<Report[]> {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return asReports(data);
}

export async function fetchAllReports(): Promise<Report[]> {
  const { data, error } = await supabase.from('reports').select('*').limit(400);
  if (error) throw new Error(error.message);
  return asReports(data).sort((a, b) => reportWeight(b) - reportWeight(a));
}
