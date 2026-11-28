const STORAGE_KEY = 'dhiu_elm_admin_login_throttle_v1';
const MAX_FAILED_ATTEMPTS = 5;
const BASE_LOCKOUT_MS = 60_000; // 60 seconds
const MAX_LOCKOUT_MS = 30 * 60_000; // 30 minutes cap

interface ThrottleState {
  failedAttempts: number;
  lockoutCount: number;
  lockedUntil: number;
}

function readState(): ThrottleState {
  if (typeof window === 'undefined') {
    return { failedAttempts: 0, lockoutCount: 0, lockedUntil: 0 };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { failedAttempts: 0, lockoutCount: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<ThrottleState>;
    return {
      failedAttempts: typeof parsed.failedAttempts === 'number' ? parsed.failedAttempts : 0,
      lockoutCount: typeof parsed.lockoutCount === 'number' ? parsed.lockoutCount : 0,
      lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : 0,
    };
  } catch {
    return { failedAttempts: 0, lockoutCount: 0, lockedUntil: 0 };
  }
}

function writeState(state: ThrottleState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLoginThrottleStatus(): {
  locked: boolean;
  remainingSeconds: number;
  failedAttempts: number;
  attemptsBeforeLock: number;
} {
  const state = readState();
  const now = Date.now();
  if (state.lockedUntil > now) {
    return {
      locked: true,
      remainingSeconds: Math.ceil((state.lockedUntil - now) / 1000),
      failedAttempts: state.failedAttempts,
      attemptsBeforeLock: 0,
    };
  }
  return {
    locked: false,
    remainingSeconds: 0,
    failedAttempts: state.failedAttempts,
    attemptsBeforeLock: Math.max(0, MAX_FAILED_ATTEMPTS - state.failedAttempts),
  };
}

export function recordFailedLoginAttempt(): {
  locked: boolean;
  remainingSeconds: number;
  failedAttempts: number;
} {
  const state = readState();
  const now = Date.now();

  // If currently locked, keep current lock
  if (state.lockedUntil > now) {
    return {
      locked: true,
      remainingSeconds: Math.ceil((state.lockedUntil - now) / 1000),
      failedAttempts: state.failedAttempts,
    };
  }

  const nextAttempts = state.failedAttempts + 1;
  if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
    const durationMs = Math.min(
      MAX_LOCKOUT_MS,
      BASE_LOCKOUT_MS * Math.pow(2, state.lockoutCount),
    );
    const nextState: ThrottleState = {
      failedAttempts: 0,
      lockoutCount: state.lockoutCount + 1,
      lockedUntil: now + durationMs,
    };
    writeState(nextState);
    return {
      locked: true,
      remainingSeconds: Math.ceil(durationMs / 1000),
      failedAttempts: 0,
    };
  }

  writeState({
    failedAttempts: nextAttempts,
    lockoutCount: state.lockoutCount,
    lockedUntil: 0,
  });

  return {
    locked: false,
    remainingSeconds: 0,
    failedAttempts: nextAttempts,
  };
}

export function resetLoginThrottle(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
