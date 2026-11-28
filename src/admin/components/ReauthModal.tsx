import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Button, Modal } from '../../components/ui';
import { useAuth } from '../../hooks';

interface ReauthModalProps {
  open: boolean;
  onClose: () => void;
  onConfirmed: (password?: string) => Promise<void> | void;
  title?: string;
  description?: string;
  confirmLabel?: string;
}

/**
 * Reusable re-authentication modal required before sensitive administrative actions
 * such as changing a password, changing an email address, or deleting an administrator.
 */
export function ReauthModal({
  open,
  onClose,
  onConfirmed,
  title = 'Confirm your identity',
  description = 'For your security, please verify your credentials before continuing.',
  confirmLabel = 'Verify & continue',
}: ReauthModalProps) {
  const { hasPasswordProvider, reauthenticate } = useAuth();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setPassword('');
      setShowPassword(false);
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (hasPasswordProvider && !password) {
      setError('Please enter your current password.');
      return;
    }

    setSubmitting(true);
    try {
      await reauthenticate(hasPasswordProvider ? password : undefined);
      await onConfirmed(hasPasswordProvider ? password : undefined);
      onClose();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-credential' ||
        code === 'auth/invalid-login-credentials'
      ) {
        setError('The password you entered is incorrect.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please wait a moment and try again.');
      } else if (code === 'auth/popup-closed-by-user') {
        setError('Verification was cancelled. Please try again.');
      } else if (err instanceof Error && err.message) {
        setError(err.message);
      } else {
        setError('Unable to verify your credentials. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} description={description} maxWidth="sm">
      <form id="reauth-form" onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="rounded-sm border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-xs text-danger"
          >
            {error}
          </div>
        ) : null}

        {hasPasswordProvider ? (
          <div>
            <label
              htmlFor="reauth-password"
              className="mb-1.5 block font-sans text-xs font-medium tracking-[0.02em] text-ink"
            >
              Current password
            </label>
            <div className="relative">
              <input
                id="reauth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                autoFocus
                disabled={submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your current password"
                className="w-full rounded-sm border border-border bg-surface py-2.5 pr-11 pl-3.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-primary focus:outline-none disabled:bg-bg"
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
        ) : (
          <div className="flex items-start gap-3 rounded-sm border border-border bg-bg p-3.5 text-xs leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              Your account uses Google sign-in. Select verify below to confirm your identity via Google.
            </span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={submitting}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
