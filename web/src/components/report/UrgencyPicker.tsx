import { urgencyMeta } from '../../lib/constants';

export function UrgencyPicker({ value, onChange }: { value: number | null; onChange: (level: number) => void }) {
  return (
    <div className="flex flex-col gap-2">
      {[1, 2, 3, 4, 5].map((level) => {
        const meta = urgencyMeta(level);
        const selected = value === level;
        return (
          <button
            key={level}
            type="button"
            onClick={() => onChange(level)}
            className="flex min-h-[64px] items-center gap-3 rounded-[20px] px-4 py-3 text-left transition-transform duration-150 ease-out active:scale-[0.97]"
            style={{
              background: selected ? `${meta.color}22` : '#1c1c1e',
              boxShadow: selected ? `inset 0 0 0 2px ${meta.color}` : 'inset 0 0 0 1px rgba(255,255,255,0.06)',
            }}
          >
            <span className={level === 5 ? 'critical-pulse h-3 w-3 rounded-full' : 'h-3 w-3 rounded-full'} style={{ background: meta.color }} />
            <span className="min-w-0">
              <span className="block text-[17px] font-semibold" style={{ color: meta.color }}>
                {meta.label}
              </span>
              <span className="block text-[13px] tracking-[0.01em] text-secondary">{meta.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
