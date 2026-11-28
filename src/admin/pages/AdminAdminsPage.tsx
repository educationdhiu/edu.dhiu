import {
  Info,
  KeyRound,
  Plus,
  Shield,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Badge, Button, Skeleton } from '../../components/ui';
import { useAdmins, useAuth } from '../../hooks';
import { getRoleLabel } from '../../lib/permissions';
import {
  createAdminRecord,
  deleteAdminRecord,
  provisionAdminAuthAccount,
  updateAdminActive,
  updateAdminRole,
} from '../../services';
import { VALIDATION_PATTERNS, type AdminRole, type AdminUser } from '../../types';
import { AdminInput, AdminSelect, FormField } from '../components/FormField';
import { ReauthModal } from '../components/ReauthModal';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/ToastProvider';
import { useAuditWriter } from '../hooks/useAuditWriter';

function formatTimestamp(value: unknown): string {
  if (!value) return 'Never';
  let date: Date | null = null;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'object' && value !== null) {
    const ts = value as { toDate?: () => Date; seconds?: number };
    if (typeof ts.toDate === 'function') {
      date = ts.toDate();
    } else if (typeof ts.seconds === 'number') {
      date = new Date(ts.seconds * 1000);
    }
  }
  if (date && !Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }
  return '—';
}

type PendingSensitiveAction =
  | { type: 'role'; admin: AdminUser; nextRole: AdminRole }
  | { type: 'active'; admin: AdminUser; nextActive: boolean }
  | { type: 'delete'; admin: AdminUser }
  | {
      type: 'create';
      email: string;
      name: string;
      role: AdminRole;
    };

export function AdminAdminsPage() {
  const { user, role: currentRole, sendPasswordReset } = useAuth();
  const { data: admins, loading, error } = useAdmins();
  const toast = useToast();
  const writeAudit = useAuditWriter();

  // Add admin modal state
  const [addOpen, setAddOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('editor');
  const [formError, setFormError] = useState<string | null>(null);

  // Re-auth gated sensitive action
  const [pendingAction, setPendingAction] = useState<PendingSensitiveAction | null>(null);

  const activeSuperAdminCount = useMemo(
    () => admins.filter((a) => a.role === 'superadmin' && a.active).length,
    [admins],
  );

  const canModifyTarget = (
    target: AdminUser,
    action: 'demote' | 'disable' | 'delete',
  ): { allowed: boolean; reason?: string } => {
    if (user && target.uid === user.uid) {
      return {
        allowed: false,
        reason: 'You cannot demote, disable, or delete your own administrator account.',
      };
    }
    if (
      target.role === 'superadmin' &&
      target.active &&
      activeSuperAdminCount <= 1 &&
      (action === 'demote' || action === 'disable' || action === 'delete')
    ) {
      return {
        allowed: false,
        reason: 'At least one active super administrator must remain at all times.',
      };
    }
    return { allowed: true };
  };

  const handlePrepareCreate = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const email = newEmail.trim().toLowerCase();
    const name = newName.trim();

    if (!name) {
      setFormError('Enter the administrator full name.');
      return;
    }
    if (!VALIDATION_PATTERNS.email.test(email)) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (admins.some((a) => a.email.toLowerCase() === email)) {
      setFormError('An administrator record already exists for this email.');
      return;
    }

    setPendingAction({
      type: 'create',
      email,
      name,
      role: newRole,
    });
  };

  const executePendingAction = async () => {
    if (!pendingAction) return;

    if (pendingAction.type === 'create') {
      let createdUid: string;
      try {
        const result = await provisionAdminAuthAccount(pendingAction.email, pendingAction.name);
        createdUid = result.uid;
      } catch (err) {
        const code = (err as { code?: string })?.code ?? '';
        if (code === 'auth/email-already-in-use') {
          throw new Error(
            'An account with this email already exists in Firebase Authentication. Use a different email or remove the existing Auth user in Firebase Console first.',
          );
        }
        if (code === 'auth/operation-not-allowed') {
          throw new Error(
            'Email/Password sign-in is not enabled in Firebase Authentication. Enable it in Firebase Console -> Authentication -> Sign-in method.',
          );
        }
        throw err;
      }

      await createAdminRecord(createdUid, pendingAction.email, pendingAction.role, {
        name: pendingAction.name,
        createdBy: user?.email || user?.uid || 'system',
        active: true,
        mustChangePassword: true,
        actorRole: currentRole,
      });

      await sendPasswordReset(pendingAction.email);

      await writeAudit({
        action: 'create',
        resourceType: 'admins',
        resourceId: createdUid,
        summary: `Created ${pendingAction.role} administrator ${pendingAction.email}`,
      });

      toast.success(
        'Administrator created',
        `${pendingAction.email} has been added and sent a password setup email.`,
      );

      setAddOpen(false);
      setNewEmail('');
      setNewName('');
      setNewRole('editor');
      return;
    }

    if (pendingAction.type === 'role') {
      const { admin, nextRole } = pendingAction;
      await updateAdminRole(admin.uid, nextRole, currentRole);
      await writeAudit({
        action: 'role_change',
        resourceType: 'admins',
        resourceId: admin.uid,
        summary: `Changed role for ${admin.email} from ${admin.role} to ${nextRole}`,
      });
      toast.success('Role updated', `${admin.email} is now ${getRoleLabel(nextRole)}.`);
      return;
    }

    if (pendingAction.type === 'active') {
      const { admin, nextActive } = pendingAction;
      await updateAdminActive(admin.uid, nextActive, currentRole);
      await writeAudit({
        action: 'update',
        resourceType: 'admins',
        resourceId: admin.uid,
        summary: `${nextActive ? 'Enabled' : 'Disabled'} administrator account ${admin.email}`,
      });
      toast.success(
        nextActive ? 'Account enabled' : 'Account disabled',
        `${admin.email} ${nextActive ? 'access has been restored.' : 'has been signed out and blocked from the dashboard.'}`,
      );
      return;
    }

    if (pendingAction.type === 'delete') {
      const { admin } = pendingAction;
      await deleteAdminRecord(admin.uid, currentRole);
      await writeAudit({
        action: 'delete',
        resourceType: 'admins',
        resourceId: admin.uid,
        summary: `Removed administrator record for ${admin.email}`,
      });
      toast.success(
        'Administrator removed',
        `Dashboard access for ${admin.email} was revoked immediately.`,
      );
    }
  };

  const handleSendResetEmail = async (admin: AdminUser) => {
    try {
      await sendPasswordReset(admin.email);
      toast.info('Password reset email sent', `Sent instructions to ${admin.email}.`);
    } catch (err) {
      toast.error(
        'Could not send reset email',
        err instanceof Error ? err.message : 'Please try again.',
      );
    }
  };

  const reauthCopy = (() => {
    if (!pendingAction) return { title: '', desc: '', cta: 'Confirm' };
    switch (pendingAction.type) {
      case 'create':
        return {
          title: 'Confirm new administrator',
          desc: `Verify your credentials to create ${pendingAction.name} (${pendingAction.email}) as ${getRoleLabel(pendingAction.role)} and send a password setup email.`,
          cta: 'Create administrator',
        };
      case 'role':
        return {
          title: 'Confirm role change',
          desc: `Verify your credentials to change ${pendingAction.admin.email} to ${getRoleLabel(pendingAction.nextRole)}.`,
          cta: 'Update role',
        };
      case 'active':
        return {
          title: pendingAction.nextActive
            ? 'Confirm account reactivation'
            : 'Confirm account suspension',
          desc: pendingAction.nextActive
            ? `Verify your credentials to restore administrator access for ${pendingAction.admin.email}.`
            : `Verify your credentials to disable ${pendingAction.admin.email}. They will be signed out immediately and denied all admin operations.`,
          cta: pendingAction.nextActive ? 'Enable account' : 'Disable account',
        };
      case 'delete':
        return {
          title: 'Confirm administrator removal',
          desc: `Verify your credentials to delete the administrator record for ${pendingAction.admin.email}. All dashboard and database permissions are revoked immediately. The underlying Firebase Authentication sign-in account remains in Authentication but has no admin access.`,
          cta: 'Delete administrator',
        };
    }
  })();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            Access Management
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Administrators</h2>
          <p className="mt-1 text-sm text-muted">
            Manage super administrators and content editors. Roles are enforced directly in Firestore security rules.
          </p>
        </div>

        <Button type="button" variant="primary" size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add administrator</span>
        </Button>
      </div>

      {/* Safeguard Info Banner */}
      <div className="flex items-start gap-3 rounded-sm border border-border bg-surface px-4 py-3 text-xs leading-relaxed text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <p className="font-medium text-ink">
            Active Super Administrators:{' '}
            <span className="tabular-nums">{activeSuperAdminCount}</span>
          </p>
          <p className="mt-0.5">
            Self-demotion, self-suspension, and removing the last active superadmin are blocked both
            in this interface and in Firestore security rules. New administrators receive an email
            link to set their own password. Deleting an administrator revokes all access immediately
            while leaving the inert sign-in account in Firebase Authentication.
          </p>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-sm border border-danger/30 bg-danger/5 px-4 py-3 text-xs text-danger"
        >
          Unable to load administrator accounts right now.
        </div>
      ) : null}

      {/* Admins Table */}
      <div className="overflow-hidden rounded-sm border border-border bg-surface">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-14 w-full" />
            ))}
          </div>
        ) : admins.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Shield className="mx-auto h-6 w-6 text-muted/60" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-ink">No administrator records found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-bg/60 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
                  <th className="px-4 py-3">Administrator</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last sign-in</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {admins.map((admin) => {
                  const isSelf = user?.uid === admin.uid;
                  const nextRole: AdminRole =
                    admin.role === 'superadmin' ? 'editor' : 'superadmin';
                  const demoteCheck = canModifyTarget(admin, 'demote');
                  const disableCheck = canModifyTarget(admin, 'disable');
                  const deleteCheck = canModifyTarget(admin, 'delete');

                  return (
                    <tr key={admin.uid} className="align-middle hover:bg-bg/40">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-ink">
                            {admin.name || admin.email}
                          </span>
                          {isSelf ? <Badge tone="primary">You</Badge> : null}
                        </div>
                        <p className="mt-0.5 text-xs text-muted">{admin.email}</p>
                        {admin.createdBy ? (
                          <p className="mt-0.5 text-[11px] text-muted/80">
                            Added by {admin.createdBy}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge tone={admin.role === 'superadmin' ? 'accent' : 'neutral'}>
                          {getRoleLabel(admin.role)}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={admin.active ? 'active' : 'disabled'} />
                          {admin.mustChangePassword ? (
                            <StatusBadge status="scheduled" label="Password setup pending" />
                          ) : null}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-xs tabular-nums text-muted">
                        {formatTimestamp(admin.lastSignInAt)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleSendResetEmail(admin)}
                            title="Send password reset email"
                            className="inline-flex items-center gap-1 rounded-xs border border-border bg-surface px-2 py-1 text-xs text-muted hover:border-primary/40 hover:text-primary"
                          >
                            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reset link</span>
                          </button>

                          <button
                            type="button"
                            disabled={!demoteCheck.allowed}
                            title={
                              demoteCheck.allowed
                                ? `Switch role to ${getRoleLabel(nextRole)}`
                                : demoteCheck.reason
                            }
                            onClick={() =>
                              setPendingAction({ type: 'role', admin, nextRole })
                            }
                            className="inline-flex items-center gap-1 rounded-xs border border-border bg-surface px-2 py-1 text-xs font-medium text-ink hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              Make {nextRole === 'superadmin' ? 'Superadmin' : 'Editor'}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={!disableCheck.allowed}
                            title={
                              disableCheck.allowed
                                ? admin.active
                                  ? 'Disable account'
                                  : 'Enable account'
                                : disableCheck.reason
                            }
                            onClick={() =>
                              setPendingAction({
                                type: 'active',
                                admin,
                                nextActive: !admin.active,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-xs border border-border bg-surface px-2 py-1 text-xs text-muted hover:border-primary/40 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {admin.active ? (
                              <>
                                <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Disable</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Enable</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={!deleteCheck.allowed}
                            title={
                              deleteCheck.allowed
                                ? 'Delete administrator record'
                                : deleteCheck.reason
                            }
                            aria-label={`Delete ${admin.email}`}
                            onClick={() => setPendingAction({ type: 'delete', admin })}
                            className="rounded-xs border border-border bg-surface p-1.5 text-muted hover:border-danger/40 hover:text-danger disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Admin Modal */}
      {addOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-admin-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-sm border border-border bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h3 id="add-admin-title" className="font-serif text-lg font-medium text-ink">
                Add Administrator
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close modal"
                className="rounded-xs p-1 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handlePrepareCreate} className="space-y-4 p-5">
              {formError ? (
                <div
                  role="alert"
                  className="rounded-sm border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger"
                >
                  {formError}
                </div>
              ) : null}

              <FormField label="Full Name" htmlFor="new-admin-name" required>
                <AdminInput
                  id="new-admin-name"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Department Editorial Coordinator"
                />
              </FormField>

              <FormField label="Email Address" htmlFor="new-admin-email" required>
                <AdminInput
                  id="new-admin-email"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="editor@dhiu.in"
                />
              </FormField>

              <FormField label="Role" htmlFor="new-admin-role" required>
                <AdminSelect
                  id="new-admin-role"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as AdminRole)}
                >
                  <option value="editor">Editor (Content modules &amp; messages)</option>
                  <option value="superadmin">
                    Super Administrator (Full access including settings &amp; admins)
                  </option>
                </AdminSelect>
              </FormField>

              <p className="rounded-sm border border-border bg-bg/60 px-3 py-2.5 text-xs leading-relaxed text-muted">
                A Firebase Authentication account will be created automatically without signing you
                out, and a password setup email will be sent so the new administrator can choose
                their own password.
              </p>

              <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAddOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Continue to verification
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Re-authentication Gate */}
      <ReauthModal
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirmed={executePendingAction}
        title={reauthCopy.title}
        description={reauthCopy.desc}
        confirmLabel={reauthCopy.cta}
      />
    </div>
  );
}
