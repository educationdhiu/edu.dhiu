import { useCallback } from 'react';
import { useAuth } from '../../hooks';
import { recordAuditLog } from '../../services';
import type { AuditAction } from '../../types';

export interface AuditWriteParams {
  action: AuditAction;
  resourceType: string;
  resourceId: string;
  summary: string;
}

/**
 * Convenience hook that writes an immutable audit log entry for the
 * currently authenticated administrator. Never throws to avoid masking
 * successful primary mutations if logging fails transiently.
 */
export function useAuditWriter() {
  const { user, role } = useAuth();

  return useCallback(
    async ({ action, resourceType, resourceId, summary }: AuditWriteParams) => {
      if (!user || !role) return;
      await recordAuditLog({
        actorUid: user.uid,
        actorEmail: user.email ?? 'admin@dhiu.in',
        actorRole: role,
        action,
        resourceType,
        resourceId,
        summary,
      });
    },
    [user, role],
  );
}
