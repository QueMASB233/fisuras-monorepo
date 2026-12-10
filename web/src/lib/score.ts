import type { Report } from '../types/db';

/** peso = urgencia × (1 + ln(1 + confirmaciones)) × 0.5^(edad_en_días / 7); 0 si está resuelto. */
export function reportWeight(report: Pick<Report, 'urgency' | 'confirmations_count' | 'created_at' | 'status'>): number {
  if (report.status === 'resuelto') return 0;
  const ageDays = (Date.now() - new Date(report.created_at).getTime()) / 86_400_000;
  const decay = 0.5 ** (ageDays / 7);
  return report.urgency * (1 + Math.log(1 + Math.max(report.confirmations_count, 0))) * decay;
}

export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 1;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[idx] || 1;
}
