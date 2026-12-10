import { CircleMarker, Marker } from 'react-leaflet';
import L from 'leaflet';

const pulseIcon = L.divIcon({
  className: 'fisura-pulse',
  html: '<span></span>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

export function UserDot({ lat, lng }: { lat: number; lng: number }) {
  return <CircleMarker center={[lat, lng]} radius={8} pathOptions={{ color: '#fff', weight: 2, fillColor: '#0A84FF', fillOpacity: 1 }} />;
}

export function PulseDot({ lat, lng }: { lat: number; lng: number }) {
  return <Marker position={[lat, lng]} icon={pulseIcon} interactive={false} />;
}
