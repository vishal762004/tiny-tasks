import { deleteField, doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { firebaseAuth, firestoreDb } from '../lib/firebase';

function profileRef() {
  const user = firebaseAuth.currentUser;
  if (!user || !user.emailVerified) throw new Error('Sign in with a verified email address first.');
  return doc(firestoreDb, 'users', user.uid);
}

export async function getEmailRemindersEnabled() {
  const snapshot = await getDoc(profileRef());
  if (!snapshot.exists()) return false;
  const profile = snapshot.data();
  // Legacy true values were defaults, not proof of consent. Require an explicit opt-in timestamp.
  return profile.emailRemindersEnabled === true && Boolean(profile.emailRemindersConsentAt);
}

export async function setEmailRemindersEnabled(enabled) {
  if (typeof enabled !== 'boolean') throw new Error('Reminder preference must be enabled or disabled.');
  const changes = { emailRemindersEnabled: enabled, updatedAt: serverTimestamp() };
  if (enabled) {
    changes.emailRemindersConsentAt = serverTimestamp();
  } else {
    changes.emailRemindersConsentAt = deleteField();
  }
  await updateDoc(profileRef(), changes);
  return enabled;
}
