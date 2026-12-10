export type OnboardingIcon = 'map' | 'camera' | 'hand' | 'eye' | 'shield';

export interface OnboardingSlide {
  src: string;
  title: string;
  subtitle: string;
  icon: OnboardingIcon;
}

export const ONBOARDING: OnboardingSlide[] = [
  {
    src: '/landing/01-mapa.jpg',
    title: 'El daño se ve antes del colapso.',
    subtitle: 'Un mapa de calor junta los reportes. San Vicente, Manabí y el resto de Ecuador, después de las lluvias.',
    icon: 'map',
  },
  {
    src: '/landing/02-reportar.jpg',
    title: 'Reporta con una foto.',
    subtitle: 'Ubicación, categoría y urgencia. Puedes hacerlo sin crear una cuenta.',
    icon: 'camera',
  },
  {
    src: '/landing/03-visor.jpg',
    title: 'Toca el calor y mira el daño.',
    subtitle: 'Cada punto abre los reportes de esa zona, con la foto y la urgencia.',
    icon: 'hand',
  },
  {
    src: '/landing/04-confirmar.jpg',
    title: 'Si tú también lo viste, confírmalo.',
    subtitle: 'El ojo sube la prioridad. Más confirmaciones, más arriba en la lista.',
    icon: 'eye',
  },
  {
    src: '/landing/05-autoridad.jpg',
    title: 'La autoridad cierra con evidencia.',
    subtitle: 'Ve el ranking de zonas, marca en revisión y resuelve con la foto del después.',
    icon: 'shield',
  },
];
