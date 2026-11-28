export interface PasswordCheck {
  id: string;
  label: string;
  passed: boolean;
}

export interface PasswordEvaluation {
  valid: boolean;
  score: 0 | 1 | 2 | 3 | 4;
  strengthLabel: 'Too weak' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: PasswordCheck[];
}

export const MIN_ADMIN_PASSWORD_LENGTH = 12;

export function evaluatePasswordStrength(password: string): PasswordEvaluation {
  const checks: PasswordCheck[] = [
    {
      id: 'length',
      label: `At least ${MIN_ADMIN_PASSWORD_LENGTH} characters`,
      passed: password.length >= MIN_ADMIN_PASSWORD_LENGTH,
    },
    {
      id: 'uppercase',
      label: 'At least one uppercase letter (A–Z)',
      passed: /[A-Z]/.test(password),
    },
    {
      id: 'lowercase',
      label: 'At least one lowercase letter (a–z)',
      passed: /[a-z]/.test(password),
    },
    {
      id: 'number',
      label: 'At least one number (0–9)',
      passed: /[0-9]/.test(password),
    },
    {
      id: 'symbol',
      label: 'At least one symbol (!@#$%^&*...)',
      passed: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const valid = passedCount === checks.length;

  let score: 0 | 1 | 2 | 3 | 4 = 0;
  if (password.length === 0) {
    score = 0;
  } else if (passedCount <= 2) {
    score = 1;
  } else if (passedCount === 3) {
    score = 2;
  } else if (passedCount === 4) {
    score = 3;
  } else {
    score = 4;
  }

  const strengthLabel: PasswordEvaluation['strengthLabel'] =
    score === 0
      ? 'Too weak'
      : score === 1
        ? 'Weak'
        : score === 2
          ? 'Fair'
          : score === 3
            ? 'Good'
            : 'Strong';

  return {
    valid,
    score,
    strengthLabel,
    checks,
  };
}
