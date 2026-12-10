import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import type { LatLngBounds } from 'leaflet';

export function ViewportSync({ onBounds }: { onBounds: (bounds: LatLngBounds) => void }) {
  const map = useMap();
  const ref = useRef(onBounds);
  ref.current = onBounds;
  useEffect(() => {
    let timer: number | undefined;
    const fire = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ref.current(map.getBounds()), 400);
    };
    map.on('moveend', fire);
    map.on('zoomend', fire);
    fire();
    return () => {
      window.clearTimeout(timer);
      map.off('moveend', fire);
      map.off('zoomend', fire);
    };
  }, [map]);
  return null;
}
