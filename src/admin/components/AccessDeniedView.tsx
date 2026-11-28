import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { ButtonLink } from '../../components/ui';
import { useAuth, useDocumentHead, useSiteSettings } from '../../hooks';

/**
 * Shown when a signed-in Firebase user does not hold an authorized admin role.
 * Immediately signs the account out so unauthorized sessions cannot linger.
 */
export function AccessDeniedView() {
  const { adminProfile, signOutUser } = useAuth();
  const { data: settings } = useSiteSettings();
  const signedOutRef = useRef(false);

  useDocumentHead({
    title: 'Access Denied — Administration',
    description: 'Administrator authorization required.',
    settings,
    noIndex: true,
  });

  useEffect(() => {
    if (signedOutRef.current) return;
    signedOutRef.current = true;
    const reason = adminProfile && !adminProfile.active ? 'disabled' : 'unauthorized';
    void signOutUser(reason);
  }, [adminProfile, signOutUser]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 py-12">
      <div className="w-full max-w-md rounded-sm border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-sm border border-danger/25 bg-danger/10 text-danger">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-2xl font-medium text-ink">Access denied</h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted">
          This account does not have permission to access Department Administration. You have been signed out automatically.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <ButtonLink to="/admin/login" variant="primary" size="md">
            Sign in with another account
          </ButtonLink>
          <ButtonLink to="/" variant="outline" size="md">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to website</span>
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
