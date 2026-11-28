import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check';
import { browserLocalPersistence, getAuth, GoogleAuthProvider, setPersistence } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../../firebase-applet-config.json';

export const DEFAULT_SUPERADMIN_EMAIL = 'education.dhiu@gmail.com';

export const app = initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  if (typeof window !== 'undefined') {
    try {
      return initializeFirestore(
        app,
        {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          }),
        },
        firebaseConfig.firestoreDatabaseId,
      );
    } catch {
      // Fallback for restricted/private browsing contexts or already-initialized instances
    }
  }
  return getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

// Named Firestore database provisioned for this applet with IndexedDB offline cache
export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const storage = getStorage(app);

// Persist authenticated sessions in browser storage across reloads
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence errors in restricted browser modes
});

// Enable Firebase App Check with reCAPTCHA v3 automatically when configured in firebase-applet-config.json
const recaptchaSiteKey =
  (firebaseConfig as { recaptchaSiteKey?: string }).recaptchaSiteKey?.trim() || '';

export let appCheck: AppCheck | null = null;
export const isAppCheckConfigured = Boolean(recaptchaSiteKey);

if (typeof window !== 'undefined' && recaptchaSiteKey) {
  try {
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    appCheck = null;
  }
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export { firebaseConfig };
