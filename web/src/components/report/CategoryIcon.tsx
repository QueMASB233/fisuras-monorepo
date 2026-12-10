import {
  Box,
  Building2,
  Cross,
  Droplets,
  Fence,
  GraduationCap,
  Home,
  Mountain,
  Route,
  Waypoints,
  type LucideIcon,
} from 'lucide-react';
import type { CategoryId } from '../../types/db';

const ICONS: Record<CategoryId, LucideIcon> = {
  vivienda: Home,
  edificio_publico: Building2,
  escuela: GraduationCap,
  hospital: Cross,
  puente: Waypoints,
  via: Route,
  muro_contencion: Fence,
  alcantarillado: Droplets,
  deslizamiento: Mountain,
  otro: Box,
};

export function CategoryIcon({ category, size = 18 }: { category: CategoryId; size?: number }) {
  const Icon = ICONS[category] ?? Box;
  return <Icon size={size} strokeWidth={1.75} />;
}
