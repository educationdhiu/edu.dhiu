import type { ReactNode } from 'react';

type BadgeTone = 'neutral' | 'primary' | 'accent' | 'success' | 'danger';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'border-border bg-sand-soft text-muted',
  primary: 'border-primary/20 bg-primary-soft text-primary',
  accent: 'border-accent/40 bg-accent-soft text-accent-text',
  success: 'border-success/25 bg-success/10 text-success',
  danger: 'border-danger/25 bg-danger/10 text-danger',
};

interface BadgeProps {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}

/**
 * Clean institutional status/category label.
 */
export function Badge({ tone = 'neutral', className = '', children }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 font-sans text-[11px] font-semibold tracking-[0.02em] whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
