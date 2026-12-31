import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const emulatorGoogleIdentity = Object.freeze({
  sub: 'tiny-tasks-local-google-user',
  email: 'google-emulator-user@example.com',
  email_verified: true,
  name: 'Google Emulator User',
});

export function signInWithGoogle(auth, { useEmulator = false } = {}) {
  if (useEmulator) {
    const mockIdToken = JSON.stringify(emulatorGoogleIdentity);
    return signInWithCredential(auth, GoogleAuthProvider.credential(mockIdToken));
  }

  return signInWithPopup(auth, googleProvider).catch((error) => {
    if (error?.code === 'auth/popup-blocked') {
      return signInWithRedirect(auth, googleProvider);
    }
    throw error;
  });
}
