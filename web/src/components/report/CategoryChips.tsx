import clsx from 'clsx';
import { CATEGORIES } from '../../lib/constants';
import type { CategoryId } from '../../types/db';
import { CategoryIcon } from './CategoryIcon';

export function CategoryChips({ value, onChange }: { value: CategoryId | null; onChange: (id: CategoryId) => void }) {
  return (
    <div className="snap-row -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {CATEGORIES.map((category) => {
        const selected = value === category.id;
        return (
          <button
            key={category.id}
            type="button"
            onClick={() => onChange(category.id)}
            className={clsx(
              'flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-medium transition-transform duration-150 active:scale-[0.97]',
              selected ? 'bg-[#0A84FF] text-white' : 'bg-[#2c2c2e] text-white',
            )}
          >
            <CategoryIcon category={category.id} size={16} />
            {category.label}
          </button>
        );
      })}
    </div>
  );
}
