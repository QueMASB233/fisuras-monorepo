import clsx from 'clsx';
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'text' | 'danger';

export function buttonClass(variant: Variant = 'primary', className?: string) {
  return clsx(
    'inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-[17px] font-semibold transition-transform duration-150 ease-out active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A84FF]',
    variant === 'primary' && 'bg-[#0A84FF] text-white',
    variant === 'secondary' && 'bg-[#2c2c2e] text-white',
    variant === 'text' && 'h-11 bg-transparent text-[#0A84FF]',
    variant === 'danger' && 'bg-transparent text-[#FF453A]',
    className,
  );
}

export function Button({
  variant = 'primary',
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
