import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { fetchHeatmap } from '../../lib/reports';
import { percentile } from '../../lib/score';

const gradient: Record<number, string> = {
  0.2: '#22c55e',
  0.4: '#eab308',
  0.6: '#f97316',
  0.8: '#ef4444',
  1: '#d946ef',
};

export function HeatLayer({ refreshKey, onError }: { refreshKey: number; onError?: () => void }) {
  const map = useMap();
  useEffect(() => {
    let cancelled = false;
    let layer: L.Layer | null = null;
    (window as unknown as { L: typeof L }).L = L;
    void (async () => {
      await import('leaflet.heat');
      try {
        const points = await fetchHeatmap();
        if (cancelled) return;
        const tuples = points
          .filter((point) => point.weight > 0)
          .map((point) => [point.lat, point.lng, Number(point.weight)] as [number, number, number]);
        const max = percentile(
          tuples.map((tuple) => tuple[2]),
          0.9,
        );
        layer = L.heatLayer(tuples, { radius: 28, blur: 22, maxZoom: 12, max: max || 1, gradient });
        layer.addTo(map);
      } catch {
        if (!cancelled && refreshKey === 0) onError?.();
      }
    })();
    return () => {
      cancelled = true;
      if (layer) map.removeLayer(layer);
    };
  }, [map, refreshKey, onError]);
  return null;
}
