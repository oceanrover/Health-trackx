import { Capacitor, registerPlugin } from '@capacitor/core';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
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
  type Firestore,
} from 'firebase/firestore';
import defaultFirebaseConfig from '../../../firebase-applet-config.json';
import type {
  DailyLog,
  DailyTargets,
  UserProfile,
  WeightEntry,
} from '../../types/health';
import {
  mapFirebaseAuthError as mapFirebaseAuthErrorPure,
  mapNativeGoogleAuthCancellation,
} from './authErrors';
import {
  clearCustomFirebaseConfig,
  loadSavedCustomFirebaseConfig,
  saveCustomFirebaseConfig,
  type FirebaseRuntimeConfig,
} from './customFirebaseConfig';

export { mapNativeGoogleAuthCancellation };
export type { FirebaseRuntimeConfig };

interface GoogleAuthNativeResult {
  cancelled?: boolean;
  inProgress?: boolean;
  instantAbort?: boolean;
  elapsedMs?: number;
  detail?: string;
  sha1?: string;
  idToken?: string;
  id?: string;
  displayName?: string;
  photoUrl?: string;
}

export interface NativeSignatureInfo {
  packageName: string;
  sha1: string | null;
}

interface GoogleAuthNativePlugin {
  signIn(opts: { serverClientId: string }): Promise<GoogleAuthNativeResult>;
  signOut(): Promise<void>;
  getAppSignatureInfo(): Promise<NativeSignatureInfo>;
}

const GoogleAuthNative = registerPlugin<GoogleAuthNativePlugin>('GoogleAuthNative');

function resolveInitialConfig(): FirebaseRuntimeConfig {
  const custom = loadSavedCustomFirebaseConfig();
  if (custom) return custom;
  return {
    projectId: defaultFirebaseConfig.projectId,
    appId: defaultFirebaseConfig.appId,
    apiKey: defaultFirebaseConfig.apiKey,
    authDomain: defaultFirebaseConfig.authDomain,
    firestoreDatabaseId: defaultFirebaseConfig.firestoreDatabaseId || '(default)',
    storageBucket: defaultFirebaseConfig.storageBucket,
    messagingSenderId: defaultFirebaseConfig.messagingSenderId,
    oAuthClientId: defaultFirebaseConfig.oAuthClientId,
    source: 'default',
  };
}

let activeConfig: FirebaseRuntimeConfig = resolveInitialConfig();

function initFirebasePair(cfg: FirebaseRuntimeConfig): {
  app: FirebaseApp;
  authInstance: Auth;
  dbInstance: Firestore;
} {
  const appName =
    cfg.source === 'custom'
      ? `aether-custom-${cfg.projectId}-${cfg.apiKey.slice(-6)}`
      : '[DEFAULT]';

  let app: FirebaseApp;
  const existing = getApps().find((a) => a.name === appName);
  if (existing) {
    app = existing;
  } else if (appName === '[DEFAULT]') {
    app = getApps().some((a) => a.name === '[DEFAULT]') ? getApp() : initializeApp(cfg);
  } else {
    app = initializeApp(cfg, appName);
  }

  const dbId = cfg.firestoreDatabaseId || '(default)';
  const dbInstance = dbId === '(default)' ? getFirestore(app) : getFirestore(app, dbId);
  const authInstance = getAuth(app);
  return { app, authInstance, dbInstance };
}

const initialPair = initFirebasePair(activeConfig);
export let db: Firestore = initialPair.dbInstance;
export let auth: Auth = initialPair.authInstance;

const authSubscribers = new Set<(user: User | null) => void>();
let activeAuthUnsub: (() => void) | null = null;

function bindAuthListener() {
  if (activeAuthUnsub) {
    activeAuthUnsub();
    activeAuthUnsub = null;
  }
  activeAuthUnsub = onAuthStateChanged(auth, (user) => {
    for (const cb of authSubscribers) {
      cb(user);
    }
  });
}

bindAuthListener();

export interface ActiveFirebaseSummary {
  projectId: string;
  oAuthClientId: string;
  firestoreDatabaseId: string;
  isCustom: boolean;
}

export function getActiveFirebaseSummary(): ActiveFirebaseSummary {
  return {
    projectId: activeConfig.projectId,
    oAuthClientId: activeConfig.oAuthClientId,
    firestoreDatabaseId: activeConfig.firestoreDatabaseId || '(default)',
    isCustom: activeConfig.source === 'custom',
  };
}

export async function getNativeSignatureInfo(): Promise<NativeSignatureInfo> {
  if (!Capacitor.isNativePlatform()) {
    return { packageName: 'com.aetherhealth.app', sha1: null };
  }
  try {
    const info = await GoogleAuthNative.getAppSignatureInfo();
    return {
      packageName: info.packageName || 'com.aetherhealth.app',
      sha1: info.sha1 ?? null,
    };
  } catch {
    return { packageName: 'com.aetherhealth.app', sha1: null };
  }
}

export async function applyCustomFirebaseConfig(
  nextConfig: FirebaseRuntimeConfig
): Promise<ActiveFirebaseSummary> {
  const prevAuth = auth;
  if (prevAuth.currentUser) {
    await signOut(prevAuth).catch(() => {});
  }
  const normalizedConfig: FirebaseRuntimeConfig = {
    ...nextConfig,
    firestoreDatabaseId:
      nextConfig.projectId === defaultFirebaseConfig.projectId &&
      (!nextConfig.firestoreDatabaseId || nextConfig.firestoreDatabaseId === '(default)') &&
      defaultFirebaseConfig.firestoreDatabaseId
        ? defaultFirebaseConfig.firestoreDatabaseId
        : nextConfig.firestoreDatabaseId || '(default)',
    source: 'custom',
  };
  saveCustomFirebaseConfig(normalizedConfig);
  activeConfig = normalizedConfig;
  const pair = initFirebasePair(activeConfig);
  db = pair.dbInstance;
  auth = pair.authInstance;
  bindAuthListener();
  return getActiveFirebaseSummary();
}

export async function resetToDefaultFirebaseConfig(): Promise<ActiveFirebaseSummary> {
  const prevAuth = auth;
  if (prevAuth.currentUser) {
    await signOut(prevAuth).catch(() => {});
  }
  clearCustomFirebaseConfig();
  activeConfig = resolveInitialConfig();
  const pair = initFirebasePair(activeConfig);
  db = pair.dbInstance;
  auth = pair.authInstance;
  bindAuthListener();
  return getActiveFirebaseSummary();
}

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
  _path: string | null
): never {
  const raw = error instanceof Error ? error.message.toLowerCase() : String(error ?? '').toLowerCase();
  const category = raw.includes('offline')
    ? 'offline'
    : raw.includes('permission')
    ? 'permission'
    : 'unavailable';
  throw new Error(JSON.stringify({ category, operationType }));
}

export function formatFirestoreErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (!raw) return 'Service temporarily unavailable. Try again.';
  try {
    const parsed = JSON.parse(raw) as { category?: string };
    if (parsed?.category === 'offline') {
      return 'Device is offline. Local data is saved and will sync once online.';
    }
    if (parsed?.category === 'permission') {
      return activeConfig.source === 'custom'
        ? 'Cloud sync permission denied on custom Firebase project. Check Firestore rules.'
        : 'Cloud sync permission denied for this account.';
    }
  } catch {
    // Non-JSON error handled with generic safe message below
  }
  const lower = raw.toLowerCase();
  if (lower.includes('offline')) {
    return 'Device is offline. Local data is saved and will sync once online.';
  }
  if (lower.includes('permission')) {
    return activeConfig.source === 'custom'
      ? 'Cloud sync permission denied on custom Firebase project. Check Firestore rules.'
      : 'Cloud sync permission denied for this account.';
  }
  return 'Service temporarily unavailable. Try again.';
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch {
    // Offline or unconfigured initial check fails silently
  }
}
void testConnection();

export function subscribeToGoogleAuth(
  callback: (user: User | null) => void
): () => void {
  authSubscribers.add(callback);
  callback(auth.currentUser);
  return () => {
    authSubscribers.delete(callback);
  };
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

export function mapFirebaseAuthError(error: unknown): string {
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
  return mapFirebaseAuthErrorPure(error, host);
}

export interface GoogleSignInOutcome {
  user: User | null;
  redirected?: boolean;
  cancelled?: boolean;
  error?: string;
}

let inFlightGoogleSignIn: Promise<GoogleSignInOutcome> | null = null;

export function signInWithGoogle(): Promise<GoogleSignInOutcome> {
  if (inFlightGoogleSignIn) {
    return inFlightGoogleSignIn;
  }

  const run = (async (): Promise<GoogleSignInOutcome> => {
    if (Capacitor.isNativePlatform()) {
      try {
        const serverClientId = activeConfig.oAuthClientId;
        if (!serverClientId) {
          return {
            user: null,
            error: 'Missing Google OAuth Client ID in Firebase configuration.',
          };
        }
        const nativeResult = await GoogleAuthNative.signIn({ serverClientId });
        if (nativeResult.cancelled) {
          const mapped = mapNativeGoogleAuthCancellation(nativeResult);
          return {
            user: null,
            cancelled: mapped.cancelled,
            error: mapped.error,
          };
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
        cancelled: code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request',
        error: mapFirebaseAuthError(error),
      };
    }
  })();

  inFlightGoogleSignIn = run.finally(() => {
    inFlightGoogleSignIn = null;
  });

  return inFlightGoogleSignIn;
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

export type FeedbackCategory = 'bug' | 'feature' | 'ui_design' | 'performance' | 'other';

export interface FeedbackSubmissionInput {
  id: string;
  category: FeedbackCategory;
  rating: number;
  message: string;
  appVersion: string;
  designTheme: 'liquid_glass' | 'material_design' | 'snow_animated';
}

export async function saveFeedbackToCloud(
  input: FeedbackSubmissionInput
): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return false;
  const safeId = input.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `users/${currentUser.uid}/feedback/${safeId}`;
  try {
    await setDoc(doc(db, 'users', currentUser.uid, 'feedback', safeId), {
      uid: currentUser.uid,
      category: input.category,
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      message: input.message.trim().slice(0, 1000),
      appVersion: input.appVersion.trim().slice(0, 40),
      designTheme: input.designTheme,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

