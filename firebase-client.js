import { getApp, getApps, initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Web config values identify the project; they are not server secrets.
const firebaseConfig = {
  apiKey: "AIzaSyCOeV1dvBU1SIPF4YZNKkSSMneuX8yYHks",
  authDomain: "clipcraft-e1eee.firebaseapp.com",
  projectId: "clipcraft-e1eee",
  storageBucket: "clipcraft-e1eee.firebasestorage.app",
  messagingSenderId: "288126334387",
  appId: "1:288126334387:web:48b441b1718ad54bc707c6",
  measurementId: "G-T2HW80VZKW"
};

export const firebaseConfigured = Object.values(firebaseConfig).every((value) =>
  value && !value.startsWith("YOUR_") && !value.startsWith("PASTE_")
);

let app = null;
export let auth = null;
export let db = null;
let authReadyPromise = null;
let persistencePromise = Promise.resolve();

if (firebaseConfigured) {
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  persistencePromise = setPersistence(auth, browserLocalPersistence).catch((error) => {
    console.error("Could not enable persistent Saffron sign-in.", error);
    throw error;
  });
}

function requireFirebase() {
  if (!firebaseConfigured || !auth || !db) {
    throw new Error("Firebase is not configured. Add your Firebase web config in firebase-client.js.");
  }
}

function waitForAuthState() {
  requireFirebase();
  if (!authReadyPromise) {
    authReadyPromise = new Promise((resolve, reject) => {
      let unsubscribe;
      let resolvedBeforeSubscription = false;
      unsubscribe = onAuthStateChanged(auth, (user) => {
        if (unsubscribe) unsubscribe();
        else resolvedBeforeSubscription = true;
        resolve(user);
      }, (error) => {
        if (unsubscribe) unsubscribe();
        reject(error);
      });
      if (resolvedBeforeSubscription) unsubscribe();
    });
  }
  return authReadyPromise;
}

export async function getCurrentUser() {
  requireFirebase();
  await persistencePromise;
  await waitForAuthState();
  return auth.currentUser;
}

export async function ensureUserProfile(user) {
  requireFirebase();
  if (!user || !user.uid) throw new Error("Sign in before creating a Saffron profile.");
  const profileRef = doc(db, "users", user.uid);
  const snapshot = await getDoc(profileRef);
  if (snapshot.exists()) return snapshot.data();
  const profile = {
    uid: user.uid,
    email: user.email || "",
    displayName: user.displayName || "",
    isPremium: false,
    plan: "free",
    credits: 20,
    aiCredits: 20,
    unlockedTemplates: false,
    trialCreditsGranted: true,
    createdAt: serverTimestamp()
  };
  await setDoc(profileRef, profile);
  return profile;
}

export async function getUserProfile(user) {
  requireFirebase();
  const currentUser = user || await getCurrentUser();
  if (!currentUser) return null;
  const profile = await ensureUserProfile(currentUser);
  return {
    ...profile,
    plan: profile.plan || (profile.isPremium === true ? "pro" : "free"),
    aiCredits: Number.isSafeInteger(Number(profile.aiCredits))
      ? Number(profile.aiCredits)
      : Math.max(0, Number(profile.credits) || 0)
  };
}

export function subscribeToUserProfile(user, onProfile, onError = console.error) {
  requireFirebase();
  if (!user || !user.uid) throw new Error("Sign in before subscribing to a Saffron profile.");
  return onSnapshot(doc(db, "users", user.uid), (snapshot) => {
    onProfile(snapshot.exists() ? snapshot.data() : null);
  }, onError);
}

export async function createEmailAccount(email, password, displayName) {
  requireFirebase();
  await persistencePromise;
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName.trim()) await updateProfile(credential.user, { displayName: displayName.trim() });
  await ensureUserProfile(credential.user);
  return credential.user;
}

export async function signInWithEmail(email, password) {
  requireFirebase();
  await persistencePromise;
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await ensureUserProfile(credential.user);
  return credential.user;
}

export async function signInWithGoogle() {
  requireFirebase();
  await persistencePromise;
  let credential;
  try {
    credential = await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (error) {
    if (error && error.code === "auth/unauthorized-domain") {
      throw new Error(
        `Firebase blocked sign-in from "${window.location.hostname}". In Firebase Console, open Authentication > Settings > Authorized domains and add this hostname (without https:// or a port), then reload the page.`
      );
    }
    throw error;
  }
  await ensureUserProfile(credential.user);
  return credential.user;
}

export function subscribeToAuth(callback) {
  requireFirebase();
  return onAuthStateChanged(auth, callback);
}

export async function signOutUser() {
  requireFirebase();
  await persistencePromise;
  await signOut(auth);
}


