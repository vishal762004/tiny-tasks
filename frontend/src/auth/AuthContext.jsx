import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { firebaseAuth, firestoreDb, usingFirebaseEmulators } from '../lib/firebase';
import { signInWithGoogle } from './googleSignIn';
import { createAuthStateRevision } from './authStateRevision';
import {
  invalidCredentialsMessage,
  missingAccountMessage,
  passwordResetSentMessage,
  verificationResentMessage,
  verificationSentMessage,
} from './authMessages';

const AuthContext = createContext(null);

/**
 * Firebase's hosted email-action page processes verification/reset codes,
 * then returns the user to this same-origin app route. Keep handleCodeInApp
 * false because this is a web app, not a mobile deep-link flow.
 */
function emailActionSettings(path) {
  return {
    url: new URL(path, window.location.origin).toString(),
    handleCodeInApp: false,
  };
}

function normalizeUser(firebaseUser) {
  return {
    id: firebaseUser.uid,
    uid: firebaseUser.uid,
    name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Tiny Tasks User',
    email: firebaseUser.email || '',
    photoURL: firebaseUser.photoURL || '',
    emailVerified: Boolean(firebaseUser.emailVerified),
  };
}

function profileSaveError(error) {
  const code = String(error?.code || '');
  if (code === 'permission-denied') {
    return new Error('You do not have permission to update this profile.');
  }
  if (code === 'unauthenticated') {
    return new Error('Your session has expired. Sign in again to update your profile.');
  }
  if (code === 'unavailable' || code === 'network-request-failed') {
    return new Error('Tiny Tasks could not reach the server. Check your connection and try again.');
  }
  return new Error('Your profile could not be saved. Please try again.');
}

function friendlyAuthError(error) {
  const messages = {
    'auth/email-already-in-use': 'An account already exists with this email address. Sign in instead.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/invalid-credential': invalidCredentialsMessage(usingFirebaseEmulators),
    'auth/wrong-password': invalidCredentialsMessage(usingFirebaseEmulators),
    'auth/user-not-found': missingAccountMessage(usingFirebaseEmulators),
    'auth/user-disabled': 'This account has been disabled.',
    'auth/weak-password': 'Please choose a stronger password.',
    'auth/password-does-not-meet-requirements': 'Your new password does not meet the Firebase password policy. Choose a stronger password.',
    'auth/popup-closed-by-user': 'Google sign-in was cancelled.',
    'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Allow popups and try again.',
    'auth/account-exists-with-different-credential': 'An account already exists with this email using another sign-in method. Sign in using the original method first.',
    'auth/network-request-failed': 'Could not reach Firebase Authentication. Check your connection and try again.',
    'auth/internal-error': 'Firebase Authentication could not complete the request. Try again shortly. If it keeps happening, check the Firebase project configuration and the browser console for the underlying error.',
    'auth/too-many-requests': 'Too many attempts. Please wait a while before trying again.',
    'auth/expired-action-code': 'This email link has expired. Request a new verification or password-reset email.',
    'auth/invalid-action-code': 'This email link is invalid or has already been used. Request a new link.',
    'auth/unauthorized-continue-uri': 'The email action URL is not authorized. Check Authentication → Settings → Authorized domains.',
    'auth/invalid-continue-uri': 'The email action return URL is invalid. Check the Firebase email template settings.',
    'auth/operation-not-allowed': 'This sign-in method is disabled. Enable Email/Password or Google under Firebase Authentication → Sign-in method, depending on the method you are using.',
    'auth/invalid-api-key': 'The Firebase Web API key is invalid. Copy the apiKey from the Tiny Tasks Web app configuration.',
    'auth/app-not-authorized': 'This app is not authorized for the Firebase project. Check the Web app configuration and authorized domains.',
    'auth/auth-domain-config-required': 'The Firebase Auth domain is missing. Set VITE_FIREBASE_AUTH_DOMAIN to the project Firebase Auth domain.',
    'auth/missing-email': 'Enter your email address and try again.',
    'auth/invalid-verification-code': 'The verification code is invalid. Request a new email and use its newest link.',
    'auth/invalid-verification-id': 'The verification session is invalid. Request a fresh verification link.',
    'auth/unauthorized-domain': 'This website domain is not authorized for Google sign-in. Add localhost or your live domain under Firebase Authentication → Settings → Authorized domains.',
    'auth/invalid-oauth-client-id': 'Google sign-in OAuth client is invalid. Check the Google provider configuration in Firebase Authentication.',
    'auth/web-storage-unsupported': 'Your browser is blocking the storage required for Google sign-in. Enable cookies/site storage and try again.',
    'auth/cancelled-popup-request': 'Another sign-in popup is already open. Close it and try again.',
    'auth/email-not-verified': 'Your email address is not verified yet. Check your inbox or request another verification email.',
    'auth/quota-exceeded': 'Firebase temporarily limited email delivery. Wait and try again later.',
  };

  const result = new Error(messages[error?.code] || error?.message || 'Authentication failed. Please try again.');
  result.code = error?.code;
  result.cause = error;
  if (error?.accountCreated) result.accountCreated = true;
  return result;
}

async function ensureUserProfile(firebaseUser, isCurrent = () => true) {
  const profileRef = doc(firestoreDb, 'users', firebaseUser.uid);
  const profileSnapshot = await getDoc(profileRef);
  if (!isCurrent()) return { avatarData: '' };
  const displayName = (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Tiny Tasks User').slice(0, 80);
  const photoURL = firebaseUser.photoURL || '';

  if (!profileSnapshot.exists()) {
    await setDoc(profileRef, {
      uid: firebaseUser.uid,
      displayName,
      email: firebaseUser.email || '',
      photoURL,
      avatarData: '',
      emailRemindersEnabled: false,
      authCreatedAt: firebaseUser.metadata?.creationTime ? new Date(firebaseUser.metadata.creationTime) : new Date(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    await updateDoc(profileRef, {
      displayName,
      photoURL,
      updatedAt: serverTimestamp(),
    });
  }
  return { avatarData: profileSnapshot.exists() ? profileSnapshot.data()?.avatarData || '' : '' };
}

async function recordSuccessfulSignIn(firebaseUser) {
  const eventRef = doc(collection(firestoreDb, 'users', firebaseUser.uid, 'loginEvents'));
  await setDoc(eventRef, { createdAt: serverTimestamp() });
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const authRevision = createAuthStateRevision();
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      // Auth callbacks are not serialized around their asynchronous Firestore
      // work. Ignore an older callback if sign-out or another account event
      // arrives before it finishes.
      const revision = authRevision.begin();
      const isCurrent = () => active && authRevision.isCurrent(revision);

      try {
        if (!firebaseUser || !firebaseUser.emailVerified) {
          if (isCurrent()) setUser(null);
          return;
        }

        await firebaseUser.getIdToken(true);
        if (!isCurrent()) return;

        let profileData = { avatarData: '' };
        try {
          profileData = await ensureUserProfile(firebaseUser, isCurrent);
        } catch (profileError) {
          // Keep authentication separate from profile persistence errors.
          if (isCurrent()) {
            console.error('Unable to synchronize the Tiny Tasks profile:', profileError);
          }
        }

        if (isCurrent()) {
          setUser({ ...normalizeUser(firebaseUser), photoURL: profileData.avatarData || firebaseUser.photoURL || '' });
        }
      } catch (authError) {
        if (isCurrent()) {
          console.error('Unable to restore the Firebase session:', authError);
          setUser(null);
        }
      } finally {
        if (isCurrent()) setLoading(false);
      }
    });

    return () => {
      active = false;
      authRevision.invalidate();
      unsubscribe();
    };
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    let accountCreated = false;
    try {
      const cleanName = String(name || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanName || cleanName.length > 80) {
        throw new Error('Enter a name between 1 and 80 characters.');
      }
      if (String(password || '').length < 8) {
        throw new Error('Use a password with at least 8 characters.');
      }

      const result = await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, password);
      accountCreated = true;
      await updateProfile(result.user, { displayName: cleanName });

      try {
        await sendEmailVerification(
          result.user,
          emailActionSettings('/verify-email?completed=1'),
        );
      } catch (sendError) {
        sendError.accountCreated = true;
        throw sendError;
      }

      return {
        email: cleanEmail,
        message: verificationSentMessage(cleanEmail, usingFirebaseEmulators),
      };
    } catch (error) {
      if (accountCreated) error.accountCreated = true;
      throw friendlyAuthError(error);
    }
  }, []);

  const login = useCallback(async ({ email, password }) => {
    try {
      const result = await signInWithEmailAndPassword(
        firebaseAuth,
        String(email || '').trim().toLowerCase(),
        password,
      );
      await reload(result.user);

      if (!result.user.emailVerified) {
        const error = new Error('Your email address is not verified yet. Use “Resend verification email” below, then open the newest email link.');
        error.code = 'auth/email-not-verified';
        throw error;
      }

      await result.user.getIdToken(true);
      let profileReady = false;
      let profileData = { avatarData: '' };
      try {
        profileData = await ensureUserProfile(result.user);
        profileReady = true;
      } catch (profileError) {
        console.error('Unable to synchronize the Tiny Tasks profile:', profileError);
      }
      if (profileReady) {
        try {
          await recordSuccessfulSignIn(result.user);
        } catch (notificationError) {
          console.error('Unable to queue the sign-in email notification:', notificationError);
        }
      }

      const appUser = { ...normalizeUser(result.user), photoURL: profileData.avatarData || result.user.photoURL || '' };
      setUser(appUser);
      return appUser;
    } catch (error) {
      throw friendlyAuthError(error);
    }
  }, []);

  const googleLogin = useCallback(async () => {
    try {
      // Local mode uses a mock Google identity; production uses real Google OAuth.
      const result = await signInWithGoogle(firebaseAuth, {
        useEmulator: usingFirebaseEmulators,
      });

      await reload(result.user);
      if (!result.user.emailVerified) {
        await signOut(firebaseAuth);
        throw new Error('Google did not return a verified email address. Try another account.');
      }
      await result.user.getIdToken(true);
      let profileReady = false;
      let profileData = { avatarData: '' };
      try {
        profileData = await ensureUserProfile(result.user);
        profileReady = true;
      } catch (profileError) {
        console.error('Unable to synchronize the Tiny Tasks profile:', profileError);
      }
      if (profileReady) {
        try {
          await recordSuccessfulSignIn(result.user);
        } catch (notificationError) {
          console.error('Unable to queue the sign-in email notification:', notificationError);
        }
      }
      const appUser = { ...normalizeUser(result.user), photoURL: profileData.avatarData || result.user.photoURL || '' };
      setUser(appUser);
      return appUser;
    } catch (error) {
      throw friendlyAuthError(error);
    }
  }, []);

  const resendVerification = useCallback(async (email) => {
    try {
      const currentUser = firebaseAuth.currentUser;
      if (!currentUser?.email) {
        throw new Error('First try signing in with the email and password you used to register. If the address is still unverified, this page will let you resend the link.');
      }
      if (email && currentUser.email.toLowerCase() !== String(email).trim().toLowerCase()) {
        throw new Error('The email address does not match the pending account.');
      }
      await reload(currentUser);
      if (currentUser.emailVerified) {
        return { message: 'Your email is already verified. Sign in to continue.' };
      }
      await sendEmailVerification(
        currentUser,
        emailActionSettings('/verify-email?completed=1'),
      );
      return { message: verificationResentMessage(currentUser.email, usingFirebaseEmulators) };
    } catch (error) {
      throw friendlyAuthError(error);
    }
  }, []);

  const forgotPassword = useCallback(async (email) => {
    try {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail) throw new Error('Enter your email address first.');
      await sendPasswordResetEmail(
        firebaseAuth,
        cleanEmail,
        emailActionSettings('/reset-password?completed=1'),
      );
      return { message: passwordResetSentMessage(cleanEmail, usingFirebaseEmulators) };
    } catch (error) {
      if (error?.code === 'auth/user-not-found') {
        return { message: usingFirebaseEmulators
          ? 'No local test account exists for this email. Create a test account in this emulator first.'
          : 'Check your inbox for password-reset instructions.' };
      }
      throw friendlyAuthError(error);
    }
  }, []);

  const verifyEmail = useCallback(async () => {
    try {
      const currentUser = firebaseAuth.currentUser;
      if (!currentUser) {
        return {
          verified: false,
          needsSignIn: true,
          message: 'The email link has returned to Tiny Tasks. Sign in with that email address so we can refresh and confirm its verified status.',
        };
      }
      await reload(currentUser);
      if (!currentUser.emailVerified) {
        throw new Error('Firebase has not marked this address as verified yet. Open the newest verification email link and try again.');
      }
      await currentUser.getIdToken(true);
      let profileData = { avatarData: '' };
      try {
        profileData = await ensureUserProfile(currentUser);
      } catch (profileError) {
        console.error('Unable to synchronize the Tiny Tasks profile after email verification:', profileError);
      }
      const appUser = { ...normalizeUser(currentUser), photoURL: profileData.avatarData || currentUser.photoURL || '' };
      setUser(appUser);
      return { verified: true, user: appUser };
    } catch (error) {
      throw friendlyAuthError(error);
    }
  }, []);

  const saveProfile = useCallback(async ({ name, avatarData }) => {
    const currentUser = firebaseAuth.currentUser;
    if (!currentUser || !currentUser.emailVerified) throw new Error('Please sign in again to edit your profile.');
    const cleanName = String(name || '').trim();
    const cleanAvatar = String(avatarData || '');
    if (!cleanName || cleanName.length > 80) throw new Error('Enter a name between 1 and 80 characters.');
    const isCompressedImage = cleanAvatar.startsWith('data:image/jpeg;base64,') && cleanAvatar.length <= 350000;
    let isGooglePhoto = false;
    if (cleanAvatar.startsWith('https://')) {
      try {
        const photoUrl = new URL(cleanAvatar);
        isGooglePhoto = photoUrl.hostname === 'googleusercontent.com' || photoUrl.hostname.endsWith('.googleusercontent.com');
      } catch {
        isGooglePhoto = false;
      }
    }
    if (cleanAvatar && !isCompressedImage && !isGooglePhoto) {
      throw new Error('Choose a smaller JPG or PNG profile picture.');
    }
    const profileRef = doc(firestoreDb, 'users', currentUser.uid);
    let profileSnapshot;
    try {
      profileSnapshot = await getDoc(profileRef);
    } catch (error) {
      console.error('Unable to read the profile before saving:', error?.code || 'unknown');
      throw profileSaveError(error);
    }
    if (!profileSnapshot.exists()) {
      throw new Error('Your profile could not be found. Refresh the page and try again.');
    }

    const previousProfile = profileSnapshot.data();
    try {
      await updateDoc(profileRef, {
        displayName: cleanName,
        avatarData: cleanAvatar,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Unable to save the Firestore profile:', error?.code || 'unknown');
      throw profileSaveError(error);
    }

    try {
      await updateProfile(currentUser, { displayName: cleanName });
    } catch (authError) {
      // Authentication and Firestore cannot share a transaction. Restore the
      // Firestore values if the Auth profile update fails, avoiding a false success.
      try {
        await updateDoc(profileRef, {
          displayName: previousProfile.displayName || currentUser.displayName || currentUser.email?.split('@')[0] || 'Tiny Tasks User',
          avatarData: previousProfile.avatarData || '',
          updatedAt: serverTimestamp(),
        });
      } catch (rollbackError) {
        console.error('Unable to restore the profile after an authentication update failed:', rollbackError);
        throw new Error('Your profile could not be fully synchronized. Check your connection and try saving again.');
      }
      throw friendlyAuthError(authError);
    }

    setUser((previous) => previous ? { ...previous, name: cleanName, photoURL: cleanAvatar } : previous);
    return { name: cleanName, photoURL: cleanAvatar };
  }, []);

  const logout = useCallback(async () => {
    try {
      await signOut(firebaseAuth);
      setUser(null);
    } catch (error) {
      throw friendlyAuthError(error);
    }
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    emulatorMode: usingFirebaseEmulators,
    register,
    login,
    googleLogin,
    verifyEmail,
    resendVerification,
    forgotPassword,
    saveProfile,
    logout,
  }), [user, loading, register, login, googleLogin, verifyEmail, resendVerification, forgotPassword, saveProfile, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
