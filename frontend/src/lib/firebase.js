import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  getFirestore,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const requiredConfigKeys = ['apiKey', 'authDomain', 'projectId', 'appId'];
const invalidConfigKeys = requiredConfigKeys.filter((key) => {
  const value = String(firebaseConfig[key] || '').trim();
  return !value || /^(YOUR_|PASTE_|REPLACE_ME|undefined|null)/i.test(value);
});

if (invalidConfigKeys.length > 0) {
  throw new Error(
    `Firebase configuration is missing or still contains placeholders: ${invalidConfigKeys.join(', ')}. ` +
    'For local development copy frontend/.env.production.example to frontend/.env.local. ' +
    'For a production build, copy it to frontend/.env.production.local. Fill it from Firebase Project settings → Your apps → Tiny Tasks Web → Config.',
  );
}

const emulatorRequested = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';
export const usingFirebaseEmulators = import.meta.env.DEV && emulatorRequested;

if (import.meta.env.PROD && emulatorRequested) {
  throw new Error('Firebase emulators must not be enabled in a production build. Set VITE_USE_FIREBASE_EMULATORS=false in the production environment.');
}

if (import.meta.env.PROD && firebaseConfig.projectId !== 'tiny-tasks-production') {
  throw new Error('This production build must use the Tiny Tasks Production Firebase project (tiny-tasks-production).');
}

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const firestoreDb = getFirestore(firebaseApp);

if (usingFirebaseEmulators) {
  // Keep emulator connections idempotent when Vite hot-reloads this module.
  const connectionKey = Symbol.for('tiny-tasks.firebase-emulator-connections');
  const connections = globalThis[connectionKey] ??= { auth: false, firestore: false };

  if (!connections.auth) {
    connectAuthEmulator(firebaseAuth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connections.auth = true;
  }

  if (!connections.firestore) {
    connectFirestoreEmulator(firestoreDb, '127.0.0.1', 8080);
    connections.firestore = true;
  }
}

export default firebaseApp;
