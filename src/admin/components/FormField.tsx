import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required,
  hint,
  error,
  action,
  children,
  className = '',
}: FormFieldProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="block text-xs font-medium text-ink">
          {label}
          {required ? (
            <span className="ml-0.5 text-accent-text" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        {action}
      </div>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] leading-relaxed text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

const BASE_CONTROL_CLASSES =
  'w-full rounded-sm border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/65 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-bg/70 disabled:text-muted';

export const AdminInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }
>(function AdminInput({ hasError, className = '', ...props }, ref) {
  return (
    <input
      ref={ref}
      className={`${BASE_CONTROL_CLASSES} ${
        hasError ? 'border-danger/60 focus:border-danger focus:ring-danger/15' : 'border-border'
      } ${className}`}
      {...props}
    />
  );
});

export const AdminTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }
>(function AdminTextarea({ hasError, className = '', ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={`${BASE_CONTROL_CLASSES} resize-y leading-relaxed ${
        hasError ? 'border-danger/60 focus:border-danger focus:ring-danger/15' : 'border-border'
      } ${className}`}
      {...props}
    />
  );
});

export const AdminSelect = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }
>(function AdminSelect({ hasError, className = '', ...props }, ref) {
  return (
    <select
      ref={ref}
      className={`${BASE_CONTROL_CLASSES} ${
        hasError ? 'border-danger/60 focus:border-danger focus:ring-danger/15' : 'border-border'
      } ${className}`}
      {...props}
    />
  );
});

export interface AdminToggleProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function AdminToggle({
  id,
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: AdminToggleProps) {
  return (
    <label
      htmlFor={id}
      className={`flex items-start justify-between gap-4 rounded-sm border border-border bg-bg/40 px-3.5 py-2.5 ${
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-primary/30'
      }`}
    >
      <span className="min-w-0">
        <span className="block text-xs font-medium text-ink">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">{description}</span>
        ) : null}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
          checked ? 'border-primary bg-primary' : 'border-border bg-border/60'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  );
}
