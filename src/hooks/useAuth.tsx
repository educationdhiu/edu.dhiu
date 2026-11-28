import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  type User,
} from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  auth,
  ensureCoreDocumentsExist,
  googleProvider,
  seedFirestoreIfEmpty,
  type SeedSummary,
} from '../lib/firebase';
import { evaluatePasswordStrength } from '../lib/passwordPolicy';
import { hasPermission, type AdminPermission } from '../lib/permissions';
import {
  clearOwnMustChangePassword,
  createAdminRecord,
  getAdminByUid,
  recordAdminLastSignIn,
  recordAuditLog,
  subscribeAdminByUid,
} from '../services';
import type { AdminRole, AdminUser } from '../types';

const BOOTSTRAP_SUPERADMIN_EMAILS = new Set([
  'education.dhiu@gmail.com',
  'yaseentype@gmail.com',
]);

const AUTH_CHANNEL_NAME = 'dhiu_elm_admin_auth_sync';
const SIGNOUT_STORAGE_KEY = 'dhiu_elm_admin_signout_ts';
const ACTIVITY_STORAGE_KEY = 'dhiu_elm_admin_last_activity';
const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const WARNING_LEAD_MS = 2 * 60 * 1000; // 2 minutes warning before auto sign-out

export type SignOutReason = 'manual' | 'inactivity' | 'unauthorized' | 'disabled';

interface AuthContextValue {
  user: User | null;
  adminProfile: AdminUser | null;
  role: AdminRole | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  mustChangePassword: boolean;
  hasPasswordProvider: boolean;
  authReady: boolean;
  seedSummary: SeedSummary | null;
  seeding: boolean;
  inactivityWarningOpen: boolean;
  inactivitySecondsLeft: number;
  lastSignOutReason: SignOutReason | null;
  can: (permission: AdminPermission) => boolean;
  refreshAdminSession: () => Promise<boolean>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  reauthenticate: (currentPassword?: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  signOutUser: (reason?: SignOutReason) => Promise<void>;
  extendSession: () => void;
  clearSignOutReason: () => void;
  runSeed: () => Promise<SeedSummary | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readLastActivity(): number {
  if (typeof window === 'undefined') return Date.now();
  try {
    const raw = window.localStorage.getItem(ACTIVITY_STORAGE_KEY);
    const parsed = raw ? Number(raw) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : Date.now();
  } catch {
    return Date.now();
  }
}

function writeLastActivity(ts: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVITY_STORAGE_KEY, String(ts));
  } catch {
    // Ignore storage access errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUser | null>(null);
  const [role, setRole] = useState<AdminRole | null>(null);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [seedSummary, setSeedSummary] = useState<SeedSummary | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [inactivityWarningOpen, setInactivityWarningOpen] = useState(false);
  const [inactivitySecondsLeft, setInactivitySecondsLeft] = useState(120);
  const [lastSignOutReason, setLastSignOutReason] = useState<SignOutReason | null>(null);

  const seededForUidRef = useRef<string | null>(null);
  const bootstrapAttemptedRef = useRef<Set<string>>(new Set());
  const bootstrapPendingRef = useRef<boolean>(false);
  const lastActivityRef = useRef<number>(Date.now());
  const channelRef = useRef<BroadcastChannel | null>(null);
  const wasAuthorizedRef = useRef<boolean>(false);
  const roleRef = useRef<AdminRole | null>(null);

  useEffect(() => {
    roleRef.current = role;
  }, [role]);

  const isAdmin = Boolean(user && adminProfile && adminProfile.active && role !== null);
  const isSuperAdmin = isAdmin && role === 'superadmin';
  const hasPasswordProvider = Boolean(
    user?.providerData.some((p) => p.providerId === 'password'),
  );

  const broadcastSignOut = useCallback(() => {
    try {
      channelRef.current?.postMessage({ type: 'SIGN_OUT', ts: Date.now() });
    } catch {
      // Ignore closed channel
    }
    try {
      window.localStorage.setItem(SIGNOUT_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const signOutUser = useCallback(
    async (reason: SignOutReason = 'manual') => {
      const current = auth.currentUser;
      const currentRole = roleRef.current;

      if (
        current &&
        currentRole &&
        current.email &&
        reason !== 'unauthorized' &&
        reason !== 'disabled'
      ) {
        await recordAuditLog({
          actorUid: current.uid,
          actorEmail: current.email,
          actorRole: currentRole,
          action: 'sign_out',
          resourceType: 'auth',
          resourceId: current.uid,
          summary:
            reason === 'inactivity'
              ? 'Automatic sign-out after 30 minutes of inactivity.'
              : 'Administrator signed out.',
        });
      }

      wasAuthorizedRef.current = false;
      seededForUidRef.current = null;
      bootstrapAttemptedRef.current.clear();
      setSeedSummary(null);
      setInactivityWarningOpen(false);
      setLastSignOutReason(reason);
      if (current) {
        try {
          window.sessionStorage.removeItem(`dhiu_elm_signin_logged_${current.uid}`);
        } catch {
          // Ignore storage error
        }
      }
      broadcastSignOut();
      await signOut(auth);
    },
    [broadcastSignOut],
  );

  // Cross-tab sign-out & activity synchronization
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
      channelRef.current = channel;
      channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
        if (event.data?.type === 'SIGN_OUT' && auth.currentUser) {
          void signOut(auth);
        }
      };
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === SIGNOUT_STORAGE_KEY && auth.currentUser) {
        void signOut(auth);
      } else if (event.key === ACTIVITY_STORAGE_KEY && event.newValue) {
        const parsed = Number(event.newValue);
        if (Number.isFinite(parsed) && parsed > lastActivityRef.current) {
          lastActivityRef.current = parsed;
          setInactivityWarningOpen(false);
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      channel?.close();
      channelRef.current = null;
    };
  }, []);

  // Auth state & real-time Firestore admins/{uid} authorization subscription
  useEffect(() => {
    let mounted = true;
    let unsubscribeAdminDoc: (() => void) | null = null;

    const cleanupAdminDocListener = () => {
      if (unsubscribeAdminDoc) {
        unsubscribeAdminDoc();
        unsubscribeAdminDoc = null;
      }
    };

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (!mounted) return;
      cleanupAdminDocListener();

      if (!firebaseUser) {
        wasAuthorizedRef.current = false;
        setUser(null);
        setAdminProfile(null);
        setRole(null);
        setMustChangePassword(false);
        setInactivityWarningOpen(false);
        setAuthReady(true);
        return;
      }

      setAuthReady(false);
      setUser(firebaseUser);

      unsubscribeAdminDoc = subscribeAdminByUid(
        firebaseUser.uid,
        (profile, meta) => {
          if (!mounted) return;

          const isActiveAdmin = Boolean(profile && profile.active === true);

          if (!profile) {
            const normalizedEmail = (firebaseUser.email ?? '').trim().toLowerCase();
            if (
              normalizedEmail &&
              BOOTSTRAP_SUPERADMIN_EMAILS.has(normalizedEmail) &&
              !bootstrapAttemptedRef.current.has(firebaseUser.uid)
            ) {
              bootstrapAttemptedRef.current.add(firebaseUser.uid);
              bootstrapPendingRef.current = true;
              void createAdminRecord(firebaseUser.uid, normalizedEmail, 'superadmin', {
                name: firebaseUser.displayName?.trim() || 'Department Superadmin',
                createdBy: 'initial-bootstrap',
                active: true,
                mustChangePassword: false,
              })
                .then(() => {
                  bootstrapPendingRef.current = false;
                  if (!mounted || seededForUidRef.current === firebaseUser.uid) return;
                  seededForUidRef.current = firebaseUser.uid;
                  void ensureCoreDocumentsExist({ isSuperAdmin: true }).catch((err) => {
                    console.error('Core Firestore configuration initialization failed:', err);
                  });
                })
                .catch((err) => {
                  bootstrapPendingRef.current = false;
                  console.error('Automatic superadmin bootstrap failed:', err);
                  if (!mounted) return;
                  setAdminProfile(null);
                  setRole(null);
                  setMustChangePassword(false);
                  setAuthReady(true);
                });
              return;
            }
          }

          if (!isActiveAdmin || !profile) {
            const wasActive = wasAuthorizedRef.current;
            const revokeReason: SignOutReason =
              profile && !profile.active ? 'disabled' : 'unauthorized';

            setAdminProfile(profile);
            setRole(null);
            setMustChangePassword(false);
            setAuthReady(true);

            // Immediately terminate active sessions if disabled or removed
            if (wasActive) {
              void signOutUser(revokeReason);
            }
            return;
          }

          wasAuthorizedRef.current = true;
          setAdminProfile(profile);
          setRole(profile.role);
          setMustChangePassword(Boolean(profile.mustChangePassword));
          lastActivityRef.current = Date.now();
          writeLastActivity(lastActivityRef.current);
          setLastSignOutReason(null);
          setAuthReady(true);

          // Log sign-in event once per browser session for this admin
          const signInSessionKey = `dhiu_elm_signin_logged_${firebaseUser.uid}`;
          let alreadyLogged = false;
          try {
            alreadyLogged = Boolean(window.sessionStorage.getItem(signInSessionKey));
            if (!alreadyLogged) {
              window.sessionStorage.setItem(signInSessionKey, '1');
            }
          } catch {
            alreadyLogged = false;
          }

          if (!alreadyLogged && firebaseUser.email) {
            void recordAdminLastSignIn(firebaseUser.uid);
            void recordAuditLog({
              actorUid: firebaseUser.uid,
              actorEmail: firebaseUser.email,
              actorRole: profile.role,
              action: 'sign_in',
              resourceType: 'auth',
              resourceId: firebaseUser.uid,
              summary: `Signed in to Department Administration (${profile.role}).`,
            });
          }

          // Ensure core siteSettings & homeContent singleton documents exist in Firestore
          // only once the admin record is confirmed on the server (no pending writes)
          if (
            !bootstrapPendingRef.current &&
            !meta.hasPendingWrites &&
            seededForUidRef.current !== firebaseUser.uid
          ) {
            seededForUidRef.current = firebaseUser.uid;
            void ensureCoreDocumentsExist({ isSuperAdmin: profile.role === 'superadmin' }).catch(
              (err) => {
                console.error('Core Firestore configuration initialization failed:', err);
              },
            );
          }
        },
        () => {
          if (!mounted) return;
          const wasActive = wasAuthorizedRef.current;
          setAdminProfile(null);
          setRole(null);
          setMustChangePassword(false);
          setAuthReady(true);
          if (wasActive) {
            void signOutUser('unauthorized');
          }
        },
      );
    });

    return () => {
      mounted = false;
      cleanupAdminDocListener();
      unsubscribeAuth();
    };
  }, [signOutUser]);

  // 30-minute inactivity timer with 2-minute warning modal
  useEffect(() => {
    if (!user || !isAdmin) {
      setInactivityWarningOpen(false);
      return;
    }

    lastActivityRef.current = Date.now();
    writeLastActivity(lastActivityRef.current);

    let lastRecorded = Date.now();
    const recordActivity = () => {
      const now = Date.now();
      if (now - lastRecorded < 5000) return;
      lastRecorded = now;
      lastActivityRef.current = now;
      writeLastActivity(now);
      setInactivityWarningOpen(false);
    };

    const events: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
    ];
    for (const evt of events) {
      window.addEventListener(evt, recordActivity, { passive: true });
    }

    const interval = window.setInterval(() => {
      const latest = Math.max(lastActivityRef.current, readLastActivity());
      lastActivityRef.current = latest;
      const elapsed = Date.now() - latest;
      const remainingMs = IDLE_TIMEOUT_MS - elapsed;

      if (remainingMs <= 0) {
        window.clearInterval(interval);
        void signOutUser('inactivity');
      } else if (remainingMs <= WARNING_LEAD_MS) {
        setInactivityWarningOpen(true);
        setInactivitySecondsLeft(Math.ceil(remainingMs / 1000));
      } else {
        setInactivityWarningOpen(false);
      }
    }, 1000);

    return () => {
      window.clearInterval(interval);
      for (const evt of events) {
        window.removeEventListener(evt, recordActivity);
      }
    };
  }, [user, isAdmin, signOutUser]);

  const extendSession = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    writeLastActivity(now);
    setInactivityWarningOpen(false);
    setInactivitySecondsLeft(120);
  }, []);

  const refreshAdminSession = useCallback(async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    try {
      const profile = await getAdminByUid(current.uid);
      if (!profile || !profile.active) {
        setAdminProfile(profile);
        setRole(null);
        setMustChangePassword(false);
        return false;
      }
      setAdminProfile(profile);
      setRole(profile.role);
      setMustChangePassword(Boolean(profile.mustChangePassword));
      return true;
    } catch {
      setAdminProfile(null);
      setRole(null);
      setMustChangePassword(false);
      return false;
    }
  }, []);

  const runSeed = useCallback(async (): Promise<SeedSummary | null> => {
    if (!auth.currentUser) return null;
    setSeeding(true);
    try {
      const result = await seedFirestoreIfEmpty(auth.currentUser, {
        isSuperAdmin: role === 'superadmin',
      });
      setSeedSummary(result);
      if (result.seeded && role && auth.currentUser.email) {
        void recordAuditLog({
          actorUid: auth.currentUser.uid,
          actorEmail: auth.currentUser.email,
          actorRole: role,
          action: 'seed',
          resourceType: 'firestore',
          resourceId: 'collections',
          summary: result.message,
        });
      }
      return result;
    } finally {
      setSeeding(false);
    }
  }, [role]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const trimmed = email.trim();
    if (!trimmed) return;
    try {
      await sendPasswordResetEmail(auth, trimmed);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      // Never disclose whether an email address exists in Firebase Auth
      if (code === 'auth/user-not-found' || code === 'auth/invalid-email') {
        return;
      }
      throw err;
    }
  }, []);

  const reauthenticate = useCallback(async (currentPassword?: string) => {
    const current = auth.currentUser;
    if (!current || !current.email) {
      throw new Error('No active authenticated session.');
    }

    const usesPassword = current.providerData.some((p) => p.providerId === 'password');
    if (usesPassword) {
      if (!currentPassword) {
        throw new Error('Please enter your current password to continue.');
      }
      const cred = EmailAuthProvider.credential(current.email, currentPassword);
      await reauthenticateWithCredential(current, cred);
    } else {
      await reauthenticateWithPopup(current, googleProvider);
    }
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const current = auth.currentUser;
      if (!current || !current.email || !role) {
        throw new Error('No active administrator session.');
      }

      const evaluation = evaluatePasswordStrength(newPassword);
      if (!evaluation.valid) {
        throw new Error(
          'New password must be at least 12 characters and include uppercase, lowercase, a number, and a symbol.',
        );
      }

      if (currentPassword === newPassword) {
        throw new Error('New password must be different from your current password.');
      }

      await reauthenticate(currentPassword);
      await updatePassword(current, newPassword);

      // Clear mustChangePassword in Firestore admins/{uid}
      await clearOwnMustChangePassword(current.uid);
      setAdminProfile((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
      setMustChangePassword(false);

      await recordAuditLog({
        actorUid: current.uid,
        actorEmail: current.email,
        actorRole: role,
        action: 'password_changed',
        resourceType: 'admin',
        resourceId: current.uid,
        summary: 'Administrator updated account password.',
      });
    },
    [reauthenticate, role],
  );

  const can = useCallback(
    (permission: AdminPermission) => hasPermission(role, permission),
    [role],
  );

  const clearSignOutReason = useCallback(() => {
    setLastSignOutReason(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      adminProfile,
      role,
      isAdmin,
      isSuperAdmin,
      mustChangePassword,
      hasPasswordProvider,
      authReady,
      seedSummary,
      seeding,
      inactivityWarningOpen,
      inactivitySecondsLeft,
      lastSignOutReason,
      can,
      refreshAdminSession,
      signInWithGoogle,
      signInWithEmail,
      sendPasswordReset,
      reauthenticate,
      changePassword,
      signOutUser,
      extendSession,
      clearSignOutReason,
      runSeed,
    }),
    [
      user,
      adminProfile,
      role,
      isAdmin,
      isSuperAdmin,
      mustChangePassword,
      hasPasswordProvider,
      authReady,
      seedSummary,
      seeding,
      inactivityWarningOpen,
      inactivitySecondsLeft,
      lastSignOutReason,
      can,
      refreshAdminSession,
      signInWithGoogle,
      signInWithEmail,
      sendPasswordReset,
      reauthenticate,
      changePassword,
      signOutUser,
      extendSession,
      clearSignOutReason,
      runSeed,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
