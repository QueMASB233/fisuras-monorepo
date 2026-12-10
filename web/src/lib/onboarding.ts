export type OnboardingIcon = 'map' | 'camera' | 'hand' | 'eye' | 'shield';

export interface OnboardingSlide {
  src: string;
  title: string;
  subtitle: string;
  icon: OnboardingIcon;
}

export const ONBOARDING: OnboardingSlide[] = [
  {
    src: '/onboarding/01-mapa.png',
    title: 'Mira el riesgo en tu zona',
    subtitle: 'Un mapa de calor muestra dónde hay más daños estructurales reportados en Ecuador.',
    icon: 'map',
  },
  {
    src: '/onboarding/02-reportar.png',
    title: 'Reporta en 30 segundos',
    subtitle: 'Toma una foto, elige la urgencia y tu ubicación se agrega sola.',
    icon: 'camera',
  },
  {
    src: '/onboarding/03-visor.png',
    title: 'Toca el mapa y mira los daños',
    subtitle: 'Toca cualquier zona caliente para ver los reportes con sus fotos.',
    icon: 'hand',
  },
  {
    src: '/onboarding/04-confirmar.png',
    title: '¿Tú también lo viste?',
    subtitle: 'Toca el ojo para confirmar un reporte. Más confirmaciones, más prioridad.',
    icon: 'eye',
  },
  {
    src: '/onboarding/05-autoridad.png',
    title: 'Las autoridades actúan',
    subtitle: 'Ven las zonas en mayor peligro y marcan los daños como resueltos con evidencia.',
    icon: 'shield',
  },
];
