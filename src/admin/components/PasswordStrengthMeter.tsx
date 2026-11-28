import { Check, Circle } from 'lucide-react';
import { evaluatePasswordStrength } from '../../lib/passwordPolicy';

interface PasswordStrengthMeterProps {
  password: string;
}

const SCORE_BAR_COLORS: Record<number, string> = {
  0: 'bg-border',
  1: 'bg-danger',
  2: 'bg-accent',
  3: 'bg-primary/70',
  4: 'bg-primary',
};

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const evaluation = evaluatePasswordStrength(password);

  return (
    <div className="space-y-2.5 rounded-sm border border-border bg-bg/70 p-3.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-ink">Password strength</span>
        <span
          className={
            evaluation.valid
              ? 'font-medium text-primary'
              : evaluation.score >= 2
                ? 'font-medium text-accent-text'
                : 'text-muted'
          }
        >
          {password.length === 0 ? 'Not entered' : evaluation.strengthLabel}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1.5 rounded-[1px] transition-colors ${
              evaluation.score >= segment ? SCORE_BAR_COLORS[evaluation.score] : 'bg-border'
            }`}
          />
        ))}
      </div>

      <ul className="space-y-1.5 pt-1">
        {evaluation.checks.map((check) => (
          <li
            key={check.id}
            className={`flex items-center gap-2 text-xs ${
              check.passed ? 'text-ink' : 'text-muted'
            }`}
          >
            {check.passed ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 text-muted/45" aria-hidden="true" />
            )}
            <span>{check.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
