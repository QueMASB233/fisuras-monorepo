export type ReportStatus = 'abierto' | 'en_revision' | 'resuelto';
export type PropertyType = 'publico' | 'privado';

export type CategoryId =
  | 'vivienda'
  | 'edificio_publico'
  | 'escuela'
  | 'hospital'
  | 'puente'
  | 'via'
  | 'muro_contencion'
  | 'alcantarillado'
  | 'deslizamiento'
  | 'otro';

export interface Report {
  id: string;
  user_id: string | null;
  title: string;
  description: string | null;
  category: CategoryId;
  property_type: PropertyType;
  urgency: number;
  status: ReportStatus;
  lat: number;
  lng: number;
  province: string | null;
  canton: string | null;
  address_hint: string | null;
  reporter_name: string | null;
  photo_urls: string[];
  confirmations_count: number;
  created_at: string;
  reviewed_at: string | null;
  resolved_at: string | null;
  resolved_by: string | null;
  resolution_note: string | null;
  resolution_photo_url: string | null;
}

export interface Profile {
  id: string;
  role: 'citizen' | 'authority';
  display_name: string | null;
  created_at: string;
}

export interface HeatPoint {
  lat: number;
  lng: number;
  weight: number;
}

export type RiskLevel = 'critico' | 'alto' | 'medio';

export interface RiskZone {
  zone_lat: number;
  zone_lng: number;
  risk_score: number;
  report_count: number;
  critical_count: number;
  max_urgency: number;
  canton: string | null;
  province: string | null;
  cover_photo: string | null;
  report_ids: string[];
  risk_level: RiskLevel;
  risk_normalized: number;
}

export interface Stats {
  abiertos: number;
  criticos_abiertos: number;
  en_revision: number;
  resueltos_7d: number;
  provincia_mas_afectada: string | null;
  provincias: { province: string; score: number }[];
}
