interface ThemeEyebrowProps {
  label: string;
  dark?: boolean;
  centered?: boolean;
  className?: string;
}

/**
 * Signature geometric Coral / Navy Blue / Soft Cream eyebrow mark
 * unifying editorial headers across public and administrative views.
 */
export function ThemeEyebrow({
  label,
  dark = false,
  centered = false,
  className = '',
}: ThemeEyebrowProps) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 ${centered ? 'justify-center' : ''} ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 28 14"
        className="h-3.5 w-7 shrink-0"
        fill="none"
      >
        <circle cx="7" cy="7" r="6" fill="#FF6B5B" />
        <path
          d="M14 1.2A5.8 5.8 0 0 1 14 12.8V1.2Z"
          fill={dark ? '#F4EDED' : '#14213D'}
          fillOpacity={dark ? 0.95 : 0.92}
        />
        <path
          d="M20.5 1.2A5.8 5.8 0 0 1 20.5 12.8V1.2Z"
          fill={dark ? '#F4EDED' : '#14213D'}
          fillOpacity={dark ? 0.55 : 0.5}
        />
      </svg>
      <span
        className={`font-sans text-xs font-semibold tracking-[0.04em] uppercase ${
          dark ? 'text-sand-soft' : 'text-primary'
        }`}
      >
        {label}
      </span>
    </div>
  );
}

/**
 * Subtle vertical stat divider with Coral & Navy Blue geometric emblem.
 */
export function ThemeStatDivider({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative flex h-12 items-center justify-center ${className}`}>
      <span className="h-full w-px bg-border" />
      <svg viewBox="0 0 22 12" className="absolute h-3 w-5.5 bg-surface px-0.5" fill="none">
        <circle cx="6" cy="6" r="4.5" fill="#FF6B5B" />
        <path d="M12 1.8A4.2 4.2 0 0 1 12 10.2V1.8Z" fill="#14213D" />
        <path d="M17 1.8A4.2 4.2 0 0 1 17 10.2V1.8Z" fill="#14213D" fillOpacity="0.6" />
      </svg>
    </div>
  );
}
