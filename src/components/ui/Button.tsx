import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type ButtonVariant = 'primary' | 'secondary' | 'sand' | 'outline' | 'ghost' | 'danger' | 'white';
type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-sand-soft border border-primary hover:bg-primary-hover hover:border-primary-hover shadow-[var(--shadow-subtle)]',
  secondary:
    'bg-accent text-primary border border-accent hover:bg-[#FF8072] hover:border-[#FF8072] shadow-[var(--shadow-subtle)]',
  sand:
    'bg-sand text-primary border border-border hover:bg-sand/85 hover:border-primary/40 shadow-[var(--shadow-subtle)]',
  outline:
    'bg-surface text-primary border border-border hover:border-accent hover:text-accent-text hover:bg-accent-soft/50',
  ghost:
    'bg-transparent text-ink border border-transparent hover:bg-primary/8 hover:text-primary',
  danger:
    'bg-danger text-white border border-danger hover:bg-danger/90',
  white:
    'bg-sand-soft text-primary border border-sand hover:bg-accent hover:border-accent hover:text-primary shadow-[var(--shadow-subtle)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-4 py-1.5 text-xs gap-1.5',
  md: 'min-h-10 px-5 py-2.5 text-sm gap-2',
  lg: 'min-h-11 px-6 py-3 text-sm gap-2.5',
};

const BASE_CLASSES =
  'inline-flex items-center justify-center font-sans font-semibold rounded-full whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed disabled:hover:translate-y-0';

interface SharedButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children: ReactNode;
  className?: string;
}

export type ButtonProps = SharedButtonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    to?: undefined;
    href?: undefined;
  };

export type ButtonLinkProps = SharedButtonProps &
  Omit<LinkProps, 'className'> & {
    href?: undefined;
  };

export type ButtonAnchorProps = SharedButtonProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    to?: undefined;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className = '', children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? 'Please wait...' : children}
    </button>
  );
});

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </Link>
  );
}

export function ButtonAnchor({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonAnchorProps) {
  return (
    <a
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </a>
  );
}
