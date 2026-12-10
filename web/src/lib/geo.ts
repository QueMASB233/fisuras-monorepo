import { ECUADOR } from './constants';

export interface Coords {
  lat: number;
  lng: number;
  accuracy: number;
}

export interface Place {
  province: string | null;
  canton: string | null;
  address: string | null;
}

export function inEcuador(lat: number, lng: number): boolean {
  return lat >= ECUADOR.minLat && lat <= ECUADOR.maxLat && lng >= ECUADOR.minLng && lng <= ECUADOR.maxLng;
}

export function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Este dispositivo no comparte la ubicación'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 10_000,
    });
  });
}

export async function reverseGeocode(lat: number, lng: number): Promise<Place> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=es`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'es' } });
    if (!res.ok) return { province: null, canton: null, address: null };
    const data: unknown = await res.json();
    if (!data || typeof data !== 'object') return { province: null, canton: null, address: null };
    const address = 'address' in data && data.address && typeof data.address === 'object' ? data.address : null;
    const read = (key: string) => {
      if (!address || !(key in address)) return null;
      const value = (address as Record<string, unknown>)[key];
      return typeof value === 'string' ? value : null;
    };
    const display = 'display_name' in data && typeof data.display_name === 'string' ? data.display_name : null;
    return {
      province: read('state'),
      canton: read('county') || read('city') || read('town'),
      address: display,
    };
  } catch {
    return { province: null, canton: null, address: null };
  }
}

export function radiusForZoom(zoom: number): number {
  if (zoom <= 8) return 15_000;
  if (zoom <= 11) return 3_000;
  if (zoom <= 13) return 800;
  return 300;
}
