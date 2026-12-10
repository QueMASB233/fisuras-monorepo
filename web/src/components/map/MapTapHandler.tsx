import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import type { LeafletMouseEvent } from 'leaflet';
import { fetchReportsNear, radiusForZoom } from '../../lib/reports';
import type { Report } from '../../types/db';
import { useToast } from '../ui/Toast';

export function MapTapHandler({ onOpen }: { onOpen: (reports: Report[]) => void }) {
  const map = useMap();
  const toast = useToast();
  useEffect(() => {
    const onClick = (event: LeafletMouseEvent) => {
      void (async () => {
        try {
          const reports = await fetchReportsNear(event.latlng.lat, event.latlng.lng, radiusForZoom(map.getZoom()));
          if (reports.length === 0) {
            toast('Sin reportes aquí');
            return;
          }
          onOpen(reports);
        } catch {
          toast('No se pudieron cargar los reportes');
        }
      })();
    };
    map.on('click', onClick);
    return () => {
      map.off('click', onClick);
    };
  }, [map, onOpen, toast]);
  return null;
}
