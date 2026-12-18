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
import rawFirebaseConfig from '../../../firebase-applet-config.json';

export const DEFAULT_SUPERADMIN_EMAIL = 'education.dhiu@gmail.com';

const env = typeof import.meta !== 'undefined' ? import.meta.env : undefined;

const firebaseConfig = {
  ...rawFirebaseConfig,
  projectId: env?.VITE_FIREBASE_PROJECT_ID || rawFirebaseConfig.projectId,
  appId: env?.VITE_FIREBASE_APP_ID || rawFirebaseConfig.appId,
  apiKey: env?.VITE_FIREBASE_API_KEY || rawFirebaseConfig.apiKey,
  authDomain: env?.VITE_FIREBASE_AUTH_DOMAIN || rawFirebaseConfig.authDomain,
  firestoreDatabaseId:
    env?.VITE_FIREBASE_DATABASE_ID || rawFirebaseConfig.firestoreDatabaseId,
  storageBucket: env?.VITE_FIREBASE_STORAGE_BUCKET || rawFirebaseConfig.storageBucket,
  messagingSenderId:
    env?.VITE_FIREBASE_MESSAGING_SENDER_ID || rawFirebaseConfig.messagingSenderId,
  measurementId: env?.VITE_FIREBASE_MEASUREMENT_ID || rawFirebaseConfig.measurementId,
  recaptchaSiteKey:
    env?.VITE_RECAPTCHA_SITE_KEY ||
    (rawFirebaseConfig as { recaptchaSiteKey?: string }).recaptchaSiteKey ||
    '',
};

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
const bucketUri = firebaseConfig.storageBucket
  ? firebaseConfig.storageBucket.startsWith('gs://')
    ? firebaseConfig.storageBucket
    : `gs://${firebaseConfig.storageBucket}`
  : undefined;
export const storage = bucketUri ? getStorage(app, bucketUri) : getStorage(app);
storage.maxUploadRetryTime = 20000;
storage.maxOperationRetryTime = 15000;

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
