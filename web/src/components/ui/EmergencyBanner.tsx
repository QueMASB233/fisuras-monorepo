import { Phone } from 'lucide-react';
import clsx from 'clsx';

export function EmergencyBanner({ compact = false }: { compact?: boolean }) {
  return (
    <a
      href="tel:911"
      className={clsx(
        'flex items-center justify-center gap-2 bg-[rgba(255,69,58,0.16)] font-semibold text-[#FF453A]',
        compact ? 'px-3 py-1.5 text-[13px]' : 'px-4 py-3 text-[15px]',
      )}
    >
      <Phone size={compact ? 14 : 18} strokeWidth={1.75} />
      {compact ? '¿Personas en peligro? Llama al ECU 911' : '¿Hay personas en peligro? Llama al ECU 911'}
    </a>
  );
}
