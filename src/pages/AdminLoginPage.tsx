import { ArrowLeft, Clock, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Input } from '../components/ui';
import { useAuth, useDocumentHead, useSiteSettings } from '../hooks';
import {
  formatCountdown,
  getLoginThrottleStatus,
  recordFailedLoginAttempt,
  resetLoginThrottle,
} from '../lib/authThrottle';

interface LocationState {
  from?: string;
}

export function AdminLoginPage() {
  const {
    user,
    adminProfile,
    isAdmin,
    authReady,
    lastSignOutReason,
    clearSignOutReason,
    signInWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    signOutUser,
  } = useAuth();
  const { data: settings } = useSiteSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;
  const redirectTo =
    state?.from && state.from.startsWith('/admin') && state.from !== '/admin/login'
      ? state.from
      : '/admin';

  useDocumentHead({
    title: 'Administration Sign In',
    description: 'Sign in to the Department of Educational Leadership & Management administration portal.',
    settings,
    noIndex: true,
  });

  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const [throttle, setThrottle] = useState(() => getLoginThrottleStatus());

  // Tick down active lockout timer every second
  useEffect(() => {
    if (!throttle.locked) return;
    const timer = window.setInterval(() => {
      const next = getLoginThrottleStatus();
      setThrottle(next);
      if (!next.locked) {
        window.clearInterval(timer);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [throttle.locked]);

  // Redirect authenticated admins directly to dashboard; sign out inactive or non-admins cleanly
  useEffect(() => {
    if (!authReady || !user) return;
    if (isAdmin) {
      resetLoginThrottle();
      navigate(redirectTo, { replace: true });
    } else {
      const reason = adminProfile && !adminProfile.active ? 'disabled' : 'unauthorized';
      void signOutUser(reason);
    }
  }, [adminProfile, authReady, isAdmin, navigate, redirectTo, signOutUser, user]);

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    clearSignOutReason();

    const currentThrottle = getLoginThrottleStatus();
    setThrottle(currentThrottle);
    if (currentThrottle.locked) {
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(trimmedEmail, password);
      resetLoginThrottle();
      setThrottle(getLoginThrottleStatus());
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/too-many-requests') {
        setErrorMessage('Too many unsuccessful attempts. Please wait a few minutes and try again.');
      } else if (code === 'auth/network-request-failed') {
        setErrorMessage('Unable to reach the authentication service. Check your connection and try again.');
      } else {
        const nextThrottle = recordFailedLoginAttempt();
        setThrottle({
          locked: nextThrottle.locked,
          remainingSeconds: nextThrottle.remainingSeconds,
          failedAttempts: nextThrottle.failedAttempts,
          attemptsBeforeLock: Math.max(0, 5 - nextThrottle.failedAttempts),
        });
        // Always use a generic message so account existence is never revealed
        setErrorMessage('Email or password is incorrect.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(trimmedEmail);
      setResetSent(true);
    } catch {
      setErrorMessage('Unable to process the password reset request right now. Please try again shortly.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    clearSignOutReason();
    setGoogleSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setErrorMessage('Unable to complete Google sign-in. Please try again.');
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-bg px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md pt-4 sm:pt-10">
        {/* Institutional Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-sm border border-primary/20 bg-primary text-white shadow-[var(--shadow-subtle)]">
            {settings.logo ? (
              <img
                src={settings.logo}
                alt={settings.departmentName}
                className="h-9 w-9 object-contain"
              />
            ) : (
              <ShieldCheck className="h-5 w-5 text-accent" aria-hidden="true" />
            )}
          </div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
            {settings.universityName}
          </p>
          <h1 className="mt-2 font-serif text-2xl font-medium tracking-tight text-ink sm:text-[1.75rem]">
            Department Administration
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {settings.departmentName}
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-subtle)] sm:p-8">
          {lastSignOutReason === 'inactivity' ? (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-accent/40 bg-accent-soft/60 px-3.5 py-3 text-xs leading-relaxed text-ink"
            >
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
              <span>Your session ended after 30 minutes of inactivity. Sign in again to continue.</span>
            </div>
          ) : null}

          {lastSignOutReason === 'disabled' ? (
            <div
              role="alert"
              className="mb-5 rounded-sm border border-danger/30 bg-danger/5 px-3.5 py-3 text-xs leading-relaxed text-danger"
            >
              This administrator account has been disabled. Contact a super administrator to restore access.
            </div>
          ) : null}

          {lastSignOutReason === 'unauthorized' ? (
            <div
              role="alert"
              className="mb-5 rounded-sm border border-danger/30 bg-danger/5 px-3.5 py-3 text-xs leading-relaxed text-danger"
            >
              That account is not authorized to access Department Administration.
            </div>
          ) : null}

          {mode === 'login' ? (
            <>
              <div className="mb-6">
                <h2 className="font-serif text-lg font-medium text-ink">Sign in</h2>
                <p className="mt-1 text-xs text-muted">
                  Authorized faculty and departmental administrators only.
                </p>
              </div>

              {throttle.locked ? (
                <div
                  role="alert"
                  className="mb-5 rounded-sm border border-danger/30 bg-danger/5 px-4 py-3 text-xs text-danger"
                >
                  <p className="font-medium">Sign-in temporarily paused</p>
                  <p className="mt-1">
                    Too many unsuccessful attempts. Please wait{' '}
                    <span className="font-mono font-semibold">
                      {formatCountdown(throttle.remainingSeconds)}
                    </span>{' '}
                    before trying again.
                  </p>
                </div>
              ) : null}

              {errorMessage && !throttle.locked ? (
                <div
                  role="alert"
                  className="mb-5 rounded-sm border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-xs text-danger"
                >
                  {errorMessage}
                </div>
              ) : null}

              <form onSubmit={handleEmailSubmit} className="space-y-4" noValidate>
                <Input
                  id="admin-email"
                  name="email"
                  type="email"
                  label="Email address"
                  placeholder="name@institution.edu"
                  autoComplete="username"
                  required
                  disabled={submitting || throttle.locked}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="admin-password"
                      className="block font-sans text-xs font-medium tracking-[0.02em] text-ink"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setErrorMessage(null);
                        setResetSent(false);
                      }}
                      className="font-sans text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-primary-hover hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      disabled={submitting || throttle.locked}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="min-h-11 w-full rounded-xl border border-border bg-surface py-2.5 pr-11 pl-4 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-primary focus:outline-none disabled:bg-bg disabled:text-muted"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted transition-colors hover:text-ink"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  disabled={throttle.locked || googleSubmitting}
                  className="mt-2 w-full"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {throttle.locked
                      ? `Locked (${formatCountdown(throttle.remainingSeconds)})`
                      : 'Sign in'}
                  </span>
                </Button>
              </form>

              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-[11px] uppercase tracking-[0.1em] text-muted">or</span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <Button
                type="button"
                variant="outline"
                size="md"
                loading={googleSubmitting}
                disabled={submitting || throttle.locked}
                onClick={handleGoogleSignIn}
                className="w-full"
              >
                <span>Continue with Google</span>
              </Button>
            </>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="font-serif text-lg font-medium text-ink">Reset password</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Enter your administrator email address and we will send password reset instructions if an account matches.
                </p>
              </div>

              {resetSent ? (
                <div
                  role="status"
                  className="mb-5 rounded-sm border border-primary/25 bg-primary-soft px-4 py-3.5 text-xs leading-relaxed text-ink"
                >
                  If an administrator account exists for that email address, a password reset link has been sent. Please check your inbox and spam folder.
                </div>
              ) : null}

              {errorMessage ? (
                <div
                  role="alert"
                  className="mb-5 rounded-sm border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-xs text-danger"
                >
                  {errorMessage}
                </div>
              ) : null}

              <form onSubmit={handleResetSubmit} className="space-y-4" noValidate>
                <Input
                  id="reset-email"
                  name="reset-email"
                  type="email"
                  label="Administrator email"
                  placeholder="name@institution.edu"
                  autoComplete="email"
                  required
                  disabled={submitting}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  className="w-full"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Send reset link</span>
                </Button>
              </form>

              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMessage(null);
                    setResetSent(false);
                  }}
                  className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-primary transition-colors hover:text-primary-hover"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to sign in</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Return Link */}
        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-muted transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to department website</span>
          </Link>
        </div>
      </div>

      <footer className="mt-10 text-center text-[11px] text-muted">
        {settings.departmentName} · {settings.universityName}
      </footer>
    </div>
  );
}

export default AdminLoginPage;
