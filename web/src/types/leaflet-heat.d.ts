import type { Layer } from 'leaflet';

declare global {
  interface Window {
    L?: typeof import('leaflet');
  }
}

declare module 'leaflet' {
  interface HeatLayerOptions {
    radius?: number;
    blur?: number;
    maxZoom?: number;
    max?: number;
    minOpacity?: number;
    gradient?: Record<number, string>;
  }

  function heatLayer(
    latlngs: Array<[number, number, number]>,
    options?: HeatLayerOptions,
  ): Layer;
}

declare module 'leaflet.heat';

export {};
