import { CheckCircle2, Eye, EyeOff, KeyRound, Shield } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge, Button } from '../../components/ui';
import { useAuth } from '../../hooks';
import { evaluatePasswordStrength } from '../../lib/passwordPolicy';
import { getRoleLabel } from '../../lib/permissions';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { ReauthModal } from '../components/ReauthModal';

export function AdminAccountPage() {
  const { user, adminProfile, role, hasPasswordProvider, changePassword } = useAuth();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [reauthOpen, setReauthOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(newPassword);

  const handleRequestPasswordChange = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!strength.valid) {
      setError('Your new password must satisfy all security requirements listed below.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The confirmation password does not match.');
      return;
    }

    setReauthOpen(true);
  };

  const handleConfirmedReauth = async (currentPassword?: string) => {
    if (!currentPassword) {
      throw new Error('Current password confirmation is required.');
    }
    await changePassword(currentPassword, newPassword);
    setNewPassword('');
    setConfirmPassword('');
    setSuccess('Your account password has been updated.');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
          Personal Security
        </p>
        <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Account</h2>
      </div>

      {/* Identity Summary */}
      <section className="rounded-sm border border-border bg-surface p-6">
        <div className="flex items-center gap-2.5 border-b border-border pb-4">
          <Shield className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="font-serif text-base font-medium text-ink">Administrator details</h3>
        </div>

        <dl className="mt-4 divide-y divide-border text-sm">
          <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-xs font-medium text-muted">Email address</dt>
            <dd className="font-medium text-ink">{user?.email ?? '—'}</dd>
          </div>
          {adminProfile?.name || user?.displayName ? (
            <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-xs font-medium text-muted">Name</dt>
              <dd className="text-ink">{adminProfile?.name || user?.displayName}</dd>
            </div>
          ) : null}
          <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-xs font-medium text-muted">Assigned role</dt>
            <dd>
              <Badge tone={role === 'superadmin' ? 'accent' : 'primary'}>
                {getRoleLabel(role)}
              </Badge>
            </dd>
          </div>
        </dl>
      </section>

      {/* Change Password */}
      <section className="rounded-sm border border-border bg-surface p-6">
        <div className="flex items-center gap-2.5 border-b border-border pb-4">
          <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="font-serif text-base font-medium text-ink">Change password</h3>
        </div>

        {hasPasswordProvider ? (
          <form onSubmit={handleRequestPasswordChange} className="mt-5 space-y-4" noValidate>
            {success ? (
              <div
                role="status"
                className="flex items-center gap-2.5 rounded-sm border border-primary/25 bg-primary-soft px-3.5 py-3 text-xs text-ink"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{success}</span>
              </div>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="rounded-sm border border-danger/30 bg-danger/5 px-3.5 py-2.5 text-xs text-danger"
              >
                {error}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="account-new-password"
                className="mb-1.5 block font-sans text-xs font-medium tracking-[0.02em] text-ink"
              >
                New password
              </label>
              <div className="relative">
                <input
                  id="account-new-password"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter a strong new password"
                  className="w-full rounded-sm border border-border bg-surface py-2.5 pr-11 pl-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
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
                htmlFor="account-confirm-password"
                className="mb-1.5 block font-sans text-xs font-medium tracking-[0.02em] text-ink"
              >
                Confirm new password
              </label>
              <div className="relative">
                <input
                  id="account-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full rounded-sm border border-border bg-surface py-2.5 pr-11 pl-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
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

            <div className="pt-1">
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={!strength.valid || newPassword !== confirmPassword}
              >
                Update password
              </Button>
            </div>
          </form>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-muted">
            This administrator account signs in using Google authentication. Password changes and recovery are managed directly through your Google account settings.
          </p>
        )}
      </section>

      <ReauthModal
        open={reauthOpen}
        onClose={() => setReauthOpen(false)}
        onConfirmed={handleConfirmedReauth}
        title="Confirm password change"
        description="Enter your current password to verify your identity before saving the new password."
        confirmLabel="Save new password"
      />
    </div>
  );
}
