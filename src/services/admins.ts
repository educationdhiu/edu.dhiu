import { deleteApp, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  setPersistence,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, firebaseConfig, handleFirestoreError, OperationType } from '../lib/firebase';
import { assertPermission, normalizeAdminRole } from '../lib/permissions';
import type { AdminRole, AdminUser } from '../types';
import { assertEmail, clampString, normalizeId } from './validation';

const COLLECTION = 'admins';

function normalizeAdminDoc(uid: string, raw: Record<string, unknown>): AdminUser {
  const role = normalizeAdminRole(raw.role) ?? 'editor';
  const name =
    typeof raw.name === 'string'
      ? raw.name
      : typeof raw.displayName === 'string'
        ? raw.displayName
        : '';

  return {
    uid: typeof raw.uid === 'string' && raw.uid ? raw.uid : uid,
    email: typeof raw.email === 'string' ? raw.email : '',
    name,
    role,
    active: raw.active === true,
    mustChangePassword: Boolean(raw.mustChangePassword),
    createdBy: typeof raw.createdBy === 'string' ? raw.createdBy : '',
    lastSignInAt: (raw.lastSignInAt as AdminUser['lastSignInAt']) ?? null,
    createdAt: (raw.createdAt as AdminUser['createdAt']) ?? null,
    updatedAt: (raw.updatedAt as AdminUser['updatedAt']) ?? null,
  };
}

/**
 * Generates a cryptographically strong, ephemeral temporary password using
 * Web Crypto. It is passed directly to Firebase Auth during user creation and
 * never stored, logged, returned, or displayed anywhere.
 */
function generateEphemeralPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*()-_=+[]{}';
  const all = upper + lower + digits + symbols;

  const length = 28;
  const randomValues = new Uint32Array(length + 8);
  window.crypto.getRandomValues(randomValues);

  const chars: string[] = [
    upper[randomValues[0] % upper.length],
    lower[randomValues[1] % lower.length],
    digits[randomValues[2] % digits.length],
    symbols[randomValues[3] % symbols.length],
  ];

  for (let i = chars.length; i < length; i += 1) {
    chars.push(all[randomValues[i] % all.length]);
  }

  // Fisher-Yates shuffle using remaining cryptographic randomness
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomValues[(length + (i % 8)) % randomValues.length] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

/**
 * Creates a Firebase Auth Email/Password user using an isolated secondary
 * Firebase app instance with in-memory persistence so the current superadmin's
 * primary session is never interrupted.
 */
export async function provisionAdminAuthAccount(
  email: string,
  name?: string,
): Promise<{ uid: string }> {
  const safeEmail = assertEmail(email);
  const safeName = clampString(name ?? '', 120);
  const appName = `admin-provisioning-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const secondaryApp = initializeApp(firebaseConfig, appName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    await setPersistence(secondaryAuth, inMemoryPersistence);
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      safeEmail,
      generateEphemeralPassword(),
    );

    if (safeName) {
      await updateProfile(credential.user, { displayName: safeName }).catch(() => undefined);
    }

    return { uid: credential.user.uid };
  } finally {
    await signOut(secondaryAuth).catch(() => undefined);
    await deleteApp(secondaryApp).catch(() => undefined);
  }
}

export async function getAdminByUid(uid: string): Promise<AdminUser | null> {
  const safeUid = normalizeId(uid);
  try {
    const snap = await getDoc(doc(db, COLLECTION, safeUid));
    if (!snap.exists()) {
      return null;
    }
    return normalizeAdminDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${COLLECTION}/${safeUid}`);
  }
}

export function subscribeAdminByUid(
  uid: string,
  onData: (
    admin: AdminUser | null,
    meta: { fromCache: boolean; hasPendingWrites: boolean },
  ) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const safeUid = normalizeId(uid);
  return onSnapshot(
    doc(db, COLLECTION, safeUid),
    (snap) => {
      const meta = {
        fromCache: snap.metadata.fromCache,
        hasPendingWrites: snap.metadata.hasPendingWrites,
      };
      if (!snap.exists()) {
        onData(null, meta);
        return;
      }
      onData(normalizeAdminDoc(snap.id, snap.data() as Record<string, unknown>), meta);
    },
    (error) => {
      onError?.(error instanceof Error ? error : new Error(String(error)));
    },
  );
}

export function subscribeAdmins(
  onData: (admins: AdminUser[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, COLLECTION),
    (snapshot) => {
      const admins = snapshot.docs.map((d) =>
        normalizeAdminDoc(d.id, d.data() as Record<string, unknown>),
      );
      admins.sort((a, b) => a.email.localeCompare(b.email));
      onData(admins);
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

export async function createAdminRecord(
  uid: string,
  email: string,
  role: AdminRole,
  options: {
    name: string;
    createdBy: string;
    active?: boolean;
    mustChangePassword?: boolean;
    actorRole?: AdminRole | null;
  },
): Promise<void> {
  if (options.actorRole !== undefined) {
    assertPermission(options.actorRole, 'manage_admins');
  }
  const safeUid = normalizeId(uid);
  const safeEmail = assertEmail(email);
  const safeName = clampString(options.name, 120);
  const safeCreatedBy = clampString(options.createdBy || 'system', 160);

  try {
    await setDoc(doc(db, COLLECTION, safeUid), {
      uid: safeUid,
      email: safeEmail,
      name: safeName,
      role,
      active: options.active !== false,
      mustChangePassword: options.mustChangePassword !== false,
      createdBy: safeCreatedBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${COLLECTION}/${safeUid}`);
  }
}

export async function clearOwnMustChangePassword(uid: string): Promise<void> {
  const safeUid = normalizeId(uid);
  try {
    await updateDoc(doc(db, COLLECTION, safeUid), {
      mustChangePassword: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${safeUid}`);
  }
}

export async function recordAdminLastSignIn(uid: string): Promise<void> {
  const safeUid = normalizeId(uid);
  try {
    await updateDoc(doc(db, COLLECTION, safeUid), {
      lastSignInAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal metadata update
  }
}

export async function updateAdminRole(
  uid: string,
  role: AdminRole,
  actorRole?: AdminRole | null,
): Promise<void> {
  if (actorRole !== undefined) {
    assertPermission(actorRole, 'manage_admins');
  }
  const safeUid = normalizeId(uid);
  try {
    await updateDoc(doc(db, COLLECTION, safeUid), {
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${safeUid}`);
  }
}

export async function updateAdminActive(
  uid: string,
  active: boolean,
  actorRole?: AdminRole | null,
): Promise<void> {
  if (actorRole !== undefined) {
    assertPermission(actorRole, 'manage_admins');
  }
  const safeUid = normalizeId(uid);
  try {
    await updateDoc(doc(db, COLLECTION, safeUid), {
      active: Boolean(active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${safeUid}`);
  }
}

export async function deleteAdminRecord(
  uid: string,
  actorRole?: AdminRole | null,
): Promise<void> {
  if (actorRole !== undefined) {
    assertPermission(actorRole, 'manage_admins');
  }
  const safeUid = normalizeId(uid);
  try {
    await deleteDoc(doc(db, COLLECTION, safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION}/${safeUid}`);
  }
}
