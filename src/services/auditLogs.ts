import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { assertPermission } from '../lib/permissions';
import type { AdminRole, AuditLog, AuditLogInput } from '../types';
import { assertEmail, clampString, normalizeId } from './validation';

const COLLECTION = 'auditLogs';

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  const randomSuffix = Math.random().toString(36).slice(2, 10);
  const id = normalizeId(`log-${Date.now()}-${randomSuffix}`);

  const payload = {
    actorUid: normalizeId(input.actorUid),
    actorEmail: assertEmail(input.actorEmail),
    actorRole: input.actorRole,
    action: input.action,
    resourceType: clampString(input.resourceType, 60) || 'system',
    resourceId: clampString(input.resourceId, 140),
    summary: clampString(input.summary, 300) || 'Administrative action recorded',
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, COLLECTION, id), payload);
  } catch {
    // Audit logging should not crash primary user flows if transient network issues occur
  }
}

export function subscribeAuditLogs(
  actorRole: AdminRole | null,
  onData: (logs: AuditLog[]) => void,
  onError?: (error: Error) => void,
  maxItems = 50,
): Unsubscribe {
  try {
    assertPermission(actorRole, 'view_audit_logs');
  } catch (err) {
    onData([]);
    onError?.(err instanceof Error ? err : new Error(String(err)));
    return () => {};
  }

  return onSnapshot(
    collection(db, COLLECTION),
    (snapshot) => {
      const logs: AuditLog[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AuditLog, 'id'>),
      }));
      logs.sort((a, b) => {
        const aMs = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : 0;
        const bMs = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : 0;
        return bMs - aMs;
      });
      onData(logs.slice(0, maxItems));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTION);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}
