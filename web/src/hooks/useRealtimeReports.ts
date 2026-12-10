import { useEffect, useRef } from 'react';
import type { Report } from '../types/db';
import { supabase } from '../lib/supabase';

function asReport(value: unknown): Report | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== 'string' || typeof row.lat !== 'number' || typeof row.lng !== 'number') return null;
  return value as Report;
}

export function useRealtimeReports(handlers: { onInsert?: (report: Report) => void; onRefresh: () => void }) {
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    let timer: number | undefined;
    const channel = supabase
      .channel('reports-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const report = asReport(payload.new);
          if (report) ref.current.onInsert?.(report);
        }
        window.clearTimeout(timer);
        timer = window.setTimeout(() => ref.current.onRefresh(), 1500);
      })
      .subscribe();
    return () => {
      window.clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, []);
}
