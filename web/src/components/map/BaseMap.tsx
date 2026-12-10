import { useEffect, type ReactNode } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import type { Map as LeafletMap } from 'leaflet';
import 'leaflet/dist/leaflet.css';

function MapReady({ onMap }: { onMap?: (map: LeafletMap) => void }) {
  const map = useMap();
  useEffect(() => {
    onMap?.(map);
    const timer = window.setTimeout(() => map.invalidateSize(), 80);
    return () => window.clearTimeout(timer);
  }, [map, onMap]);
  return null;
}

export function BaseMap({
  center = [-1.4, -78.4],
  zoom = 7,
  children,
  onMap,
}: {
  center?: [number, number];
  zoom?: number;
  children?: ReactNode;
  onMap?: (map: LeafletMap) => void;
}) {
  return (
    <MapContainer center={center} zoom={zoom} zoomControl={false} className="h-full w-full" attributionControl>
      <TileLayer
        attribution="© OpenStreetMap contributors © CARTO"
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />
      <MapReady onMap={onMap} />
      {children}
    </MapContainer>
  );
}
