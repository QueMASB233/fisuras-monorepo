import { useEffect } from 'react';
import type { Layer } from 'leaflet';
import { useMap } from 'react-leaflet';
import { HeatLayer as LeafletHeat } from 'leaflet.heat';
import { fetchHeatmap } from '../../lib/reports';
import { percentile } from '../../lib/score';

const gradient = {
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
    let layer: Layer | null = null;
    void (async () => {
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
        const heat = new LeafletHeat(tuples, { radius: 28, blur: 22, maxZoom: 12, max: max || 1, gradient });
        layer = heat as unknown as Layer;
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
