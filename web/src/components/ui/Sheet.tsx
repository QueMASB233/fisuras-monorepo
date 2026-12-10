import { useEffect, type ReactNode } from 'react';

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      <button type="button" aria-label="Cerrar" className="absolute inset-0 bg-black/55" onClick={onClose} />
      <div
        className="sheet-in glass relative z-10 w-full max-w-lg rounded-t-[28px] px-4 pt-2"
        style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto mb-3 mt-1 h-1.5 w-10 rounded-full bg-white/25" />
        {children}
      </div>
    </div>
  );
}
