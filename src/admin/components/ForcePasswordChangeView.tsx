import { Eye, EyeOff, KeyRound, LogOut } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui';
import { useAuth, useDocumentHead, useSiteSettings } from '../../hooks';
import { evaluatePasswordStrength } from '../../lib/passwordPolicy';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

export function ForcePasswordChangeView() {
  const { user, changePassword, signOutUser } = useAuth();
  const { data: settings } = useSiteSettings();

  useDocumentHead({
    title: 'Set New Password — Administration',
    description: 'Update your initial administrator password before continuing.',
    settings,
    noIndex: true,
  });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(newPassword);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (!strength.valid) {
      setError('Please choose a new password that meets all security requirements.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The confirmation password does not match.');
      return;
    }

    setSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-credential' ||
        code === 'auth/invalid-login-credentials'
      ) {
        setError('Your current password is incorrect.');
      } else if (code === 'auth/requires-recent-login') {
        setError('Please sign out and sign in again before changing your password.');
      } else if (err instanceof Error && err.message) {
        setError(err.message);
      } else {
        setError('Unable to update your password right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-bg px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-sm border border-primary/20 bg-primary text-white">
            <KeyRound className="h-5 w-5 text-accent" aria-hidden="true" />
          </div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
            {settings.departmentName}
          </p>
          <h1 className="mt-2 font-serif text-2xl font-medium text-ink">
            Set a new password
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Before accessing Department Administration, please replace your initial password for{' '}
            <span className="font-medium text-ink">{user?.email}</span>.
          </p>
        </div>

        <div className="rounded-sm border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-7">
          {error ? (
            <div
              role="alert"
              className="mb-5 rounded-sm border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-xs text-danger"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="force-current-password"
                className="mb-1.5 block font-sans text-xs font-medium tracking-[0.02em] text-ink"
              >
                Current password
              </label>
              <div className="relative">
                <input
                  id="force-current-password"
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  disabled={submitting}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-sm border border-border bg-surface py-2.5 pr-11 pl-3.5 text-sm text-ink focus:border-primary focus:outline-none disabled:bg-bg"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-ink"
                >
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="force-new-password"
                className="mb-1.5 block font-sans text-xs font-medium tracking-[0.02em] text-ink"
              >
                New password
              </label>
              <div className="relative">
                <input
                  id="force-new-password"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  disabled={submitting}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-sm border border-border bg-surface py-2.5 pr-11 pl-3.5 text-sm text-ink focus:border-primary focus:outline-none disabled:bg-bg"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-ink"
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <PasswordStrengthMeter password={newPassword} />

            <div>
              <label
                htmlFor="force-confirm-password"
                className="mb-1.5 block font-sans text-xs font-medium tracking-[0.02em] text-ink"
              >
                Confirm new password
              </label>
              <div className="relative">
                <input
                  id="force-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  disabled={submitting}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-sm border border-border bg-surface py-2.5 pr-11 pl-3.5 text-sm text-ink focus:border-primary focus:outline-none disabled:bg-bg"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-ink"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              disabled={!strength.valid || newPassword !== confirmPassword || !currentPassword}
              className="mt-2 w-full"
            >
              Update password & continue
            </Button>
          </form>

          <div className="mt-5 border-t border-border pt-4 text-center">
            <button
              type="button"
              onClick={() => void signOutUser('manual')}
              className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-muted transition-colors hover:text-danger"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
