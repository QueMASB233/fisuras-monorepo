import type { CategoryId, Report, ReportStatus } from '../types/db';

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'vivienda', label: 'Vivienda' },
  { id: 'edificio_publico', label: 'Edificio público' },
  { id: 'escuela', label: 'Escuela' },
  { id: 'hospital', label: 'Centro de salud' },
  { id: 'puente', label: 'Puente' },
  { id: 'via', label: 'Vía' },
  { id: 'muro_contencion', label: 'Muro de contención' },
  { id: 'alcantarillado', label: 'Alcantarillado' },
  { id: 'deslizamiento', label: 'Deslizamiento' },
  { id: 'otro', label: 'Otro' },
];

export const URGENCY = [
  { level: 1, label: 'Leve', color: '#22c55e', description: 'Fisuras cosméticas' },
  { level: 2, label: 'Moderado', color: '#eab308', description: 'Grietas visibles, humedad' },
  { level: 3, label: 'Serio', color: '#f97316', description: 'Grietas estructurales, hundimientos' },
  { level: 4, label: 'Grave', color: '#ef4444', description: 'Inclinación, desprendimientos, socavamiento' },
  { level: 5, label: 'Crítico', color: '#d946ef', description: 'Riesgo inminente de colapso o personas en peligro' },
] as const;

export const ECUADOR = { minLat: -5.1, maxLat: 1.6, minLng: -92.1, maxLng: -75.1 };

export function categoryLabel(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? 'Estructura';
}

export function urgencyMeta(level: number) {
  return URGENCY.find((u) => u.level === level) ?? URGENCY[2];
}

export function statusLabel(status: ReportStatus): string {
  if (status === 'en_revision') return 'En revisión';
  if (status === 'resuelto') return 'Resuelto';
  return 'Abierto';
}

export function propertyLabel(value: Report['property_type']): string {
  return value === 'privado' ? 'Privado' : 'Público';
}
