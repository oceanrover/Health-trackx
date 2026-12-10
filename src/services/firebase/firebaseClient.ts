import { Capacitor, registerPlugin } from '@capacitor/core';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../../firebase-applet-config.json';
import type {
  DailyLog,
  DailyTargets,
  UserProfile,
  WeightEntry,
} from '../../types/health';

interface GoogleAuthNativePlugin {
  signIn(opts: { serverClientId: string }): Promise<{
    cancelled?: boolean;
    idToken?: string;
    id?: string;
    displayName?: string;
    photoUrl?: string;
  }>;
  signOut(): Promise<void>;
}

const GoogleAuthNative = registerPlugin<GoogleAuthNativePlugin>('GoogleAuthNative');

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatFirestoreErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (!raw) return 'Cloud sync unavailable right now.';
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed.error === 'string') {
      if (parsed.error.toLowerCase().includes('offline')) {
        return 'Device is offline. Local data is saved and will sync once online.';
      }
      if (parsed.error.toLowerCase().includes('permission')) {
        return 'Firestore permission denied for this account.';
      }
      return parsed.error;
    }
  } catch {
    // Plain error message
  }
  return raw;
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeToGoogleAuth(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function consumeGoogleRedirectResult(): Promise<{
  user: User | null;
  error?: string;
}> {
  if (Capacitor.isNativePlatform()) {
    return { user: null };
  }
  try {
    const result = await getRedirectResult(auth);
    return { user: result?.user ?? null };
  } catch (error) {
    return {
      user: null,
      error: mapFirebaseAuthError(error),
    };
  }
}

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in was cancelled.';
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not authorized in Firebase Auth settings.`;
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Google. Check your internet connection.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return 'Google Sign-In popup is blocked by this browser environment.';
  }
  if (code === 'NO_CREDENTIAL' || msg.includes('NO_CREDENTIAL')) {
    return 'No Google account credential available on this phone, or your APK SHA-1 fingerprint is not yet added in Firebase Console.';
  }
  return msg || 'Google Sign-In failed.';
}

export async function signInWithGoogle(): Promise<{
  user: User | null;
  redirected?: boolean;
  error?: string;
}> {
  if (Capacitor.isNativePlatform()) {
    try {
      const serverClientId = firebaseConfig.oAuthClientId;
      if (!serverClientId) {
        return {
          user: null,
          error: 'Missing Google OAuth Client ID in Firebase configuration.',
        };
      }
      const nativeResult = await GoogleAuthNative.signIn({ serverClientId });
      if (nativeResult.cancelled) {
        return { user: null, error: 'Google sign-in was cancelled.' };
      }
      if (!nativeResult.idToken) {
        return {
          user: null,
          error: 'Google did not return an ID token. Please try again.',
        };
      }
      const credential = GoogleAuthProvider.credential(nativeResult.idToken);
      const userCred = await signInWithCredential(auth, credential);
      return { user: userCred.user };
    } catch (error) {
      return {
        user: null,
        error: mapFirebaseAuthError(error),
      };
    }
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const credential = await signInWithPopup(auth, provider);
    return { user: credential.user };
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: string }).code)
        : '';

    const isTopWindow = typeof window !== 'undefined' && window.self === window.top;
    if (
      isTopWindow &&
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment')
    ) {
      try {
        await signInWithRedirect(auth, provider);
        return { user: null, redirected: true };
      } catch (redirectError) {
        return { user: null, error: mapFirebaseAuthError(redirectError) };
      }
    }

    return {
      user: null,
      error: mapFirebaseAuthError(error),
    };
  }
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
  if (Capacitor.isNativePlatform()) {
    await GoogleAuthNative.signOut().catch(() => {});
  }
}

export async function syncUserAccountToCloud(
  user: User,
  profile: UserProfile,
  targets: DailyTargets,
  uiPrefs: { theme: string; accent: string; cardStyle: string }
): Promise<void> {
  if (!user.emailVerified) return;
  const userPath = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  const displayName = (profile.name || user.displayName || 'Aether Member')
    .trim()
    .slice(0, 60);

  const safePayload = {
    uid: user.uid,
    displayName: displayName || 'Aether Member',
    ...(user.email ? { email: user.email.slice(0, 120) } : {}),
    heightCm: Math.min(250, Math.max(100, Math.round(profile.heightCm || 172))),
    weightKg: Math.min(300, Math.max(25, Number((profile.weightKg || 68).toFixed(1)))),
    age: Math.min(115, Math.max(12, Math.round(profile.age || 27))),
    gender: profile.gender,
    stepGoal: Math.min(50000, Math.max(1000, Math.round(targets.steps))),
    waterGoalMl: Math.min(6000, Math.max(500, Math.round(targets.waterMl))),
    sleepGoalHrs: Math.min(14, Math.max(4, Number(targets.sleepHrs.toFixed(1)))),
    calorieGoal: Math.min(6000, Math.max(1000, Math.round(targets.calories))),
    proteinGoalG: Math.min(400, Math.max(20, Math.round(targets.proteinG))),
    theme: uiPrefs.theme,
    accent: uiPrefs.accent,
    cardStyle: uiPrefs.cardStyle,
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await setDoc(
        docRef,
        {
          ...safePayload,
          createdAt: existingSnap.data().createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(docRef, {
        ...safePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function syncDailyLogToCloud(
  user: User,
  day: DailyLog
): Promise<void> {
  if (!user.emailVerified || !/^\d{4}-\d{2}-\d{2}$/.test(day.dateKey)) return;
  const logPath = `users/${user.uid}/dailyLogs/${day.dateKey}`;
  const docRef = doc(db, 'users', user.uid, 'dailyLogs', day.dateKey);

  const payload: Record<string, unknown> = {
    uid: user.uid,
    dateKey: day.dateKey,
    stepsCount: Math.min(200000, Math.max(0, Math.round(day.stepsCount))),
    waterMl: Math.min(15000, Math.max(0, Math.round(day.waterMl))),
    sleepMins: Math.min(1440, Math.max(0, Math.round(day.sleepMins))),
    sleepSource: day.sleepSource,
    calories: Math.min(15000, Math.max(0, Math.round(day.calories))),
    proteinG: Math.min(1000, Math.max(0, Math.round(day.proteinG))),
    sensorDistanceKm: Math.min(500, Math.max(0, Number(day.sensorDistanceKm.toFixed(2)))),
    workoutsCount: Math.min(50, Math.max(0, day.workouts.length)),
    updatedAt: serverTimestamp(),
  };

  if (day.heartRateBpm !== null && day.heartRateBpm >= 25 && day.heartRateBpm <= 240) {
    payload.heartRateBpm = Math.round(day.heartRateBpm);
  }
  if (day.hrvMs !== null && day.hrvMs >= 1 && day.hrvMs <= 300) {
    payload.hrvMs = Math.round(day.hrvMs);
  }
  if (day.spo2Pct !== null && day.spo2Pct >= 50 && day.spo2Pct <= 100) {
    payload.spo2Pct = Math.round(day.spo2Pct);
  }

  try {
    await setDoc(docRef, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, logPath);
  }
}

export async function saveWeightEntryToCloud(
  user: User,
  entry: WeightEntry
): Promise<void> {
  if (!user.emailVerified || !/^\d{4}-\d{2}-\d{2}$/.test(entry.dateKey)) return;
  const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `users/${user.uid}/weightEntries/${safeId}`;
  try {
    await setDoc(doc(db, 'users', user.uid, 'weightEntries', safeId), {
      uid: user.uid,
      dateKey: entry.dateKey,
      weightKg: Math.min(300, Math.max(25, Number(entry.weightKg.toFixed(1)))),
      timestampMs: Math.max(1, Math.round(entry.timestampMs)),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchCloudSnapshot(user: User): Promise<{
  account: Record<string, unknown> | null;
  logs: Record<string, Record<string, unknown>>;
}> {
  const userPath = `users/${user.uid}`;
  const logsPath = `users/${user.uid}/dailyLogs`;
  try {
    const [accSnap, logsSnap] = await Promise.all([
      getDoc(doc(db, 'users', user.uid)),
      getDocs(
        query(
          collection(db, 'users', user.uid, 'dailyLogs'),
          where('uid', '==', user.uid),
          limit(31)
        )
      ),
    ]);

    const logs: Record<string, Record<string, unknown>> = {};
    logsSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (typeof data.dateKey === 'string') {
        logs[data.dateKey] = data;
      }
    });

    return {
      account: accSnap.exists() ? accSnap.data() : null,
      logs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${userPath} / ${logsPath}`);
  }
}
