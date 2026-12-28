/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Firebase Web Modular SDK Client (Auth + Firestore Cloud Workspaces).
 * Synchronized verbatim with firebase-blueprint.json constraints and
 * hardened structured error handling (OperationType + FirestoreErrorInfo).
 */

import {getApp, getApps, initializeApp, type FirebaseApp} from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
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
import firebaseConfig from '../firebase-applet-config.json';
import type {VeklomLocale} from './i18n';

export const BLUEPRINT_LIMITS = {
  TITLE_MAX: 120,
  CARTRIDGE_ID_MAX: 64,
  CODE_MAX: 65536,
  DISPLAY_NAME_MAX: 120,
  EMAIL_MAX: 254,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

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

export interface CloudWorkspaceRecord {
  id: string;
  ownerId: string;
  title: string;
  cartridgeId: string;
  code: string;
  draftingGrid: 'none' | 'midnight-dots' | 'drafting-green' | 'blueprint-steel';
  authorityMode: 'studio' | 'watch';
  locale: VeklomLocale;
  epoch: number;
}

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let googleProviderInstance: GoogleAuthProvider | null = null;
let firebaseInitErrorMsg: string | null = null;

try {
  appInstance = getApps().length ? getApp() : initializeApp(firebaseConfig);
  // CRITICAL: Explicitly pass firebaseConfig.firestoreDatabaseId (never rely on '(default)')
  dbInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
  authInstance = getAuth(appInstance);
  googleProviderInstance = new GoogleAuthProvider();
} catch (initErr) {
  firebaseInitErrorMsg =
    initErr instanceof Error ? initErr.message : String(initErr);
  console.warn(
    '[VEKLOM Firebase] Deferred/unavailable in this browser context:',
    firebaseInitErrorMsg,
  );
}

export const db = dbInstance;
export const auth = authInstance;
export const googleProvider = googleProviderInstance;
export const firebaseInitError = firebaseInitErrorMsg;

export const FIREBASE_RESIDENCY = {
  region: 'northamerica-northeast1',
  locationLabel: 'Montréal, Canada',
  databaseId: firebaseConfig.firestoreDatabaseId,
} as const;

/**
 * Explicit Québec Law 25 Section 17 residency disclosure.
 * Firestore data is pinned to Montréal (northamerica-northeast1), but
 * Firebase Authentication processes login identifiers in US data centers.
 */
export const LAW_25_RESIDENCY_BOUNDARY = {
  firestoreRegion: 'northamerica-northeast1',
  firebaseAuthProcessingRegion: 'us-central (US)',
  triggersSection17Assessment: true,
  note: 'Firestore storage is pinned to Montréal; Firebase Auth and external US LLM endpoints require a Law 25 Section 17 transfer assessment (EFVP) or inline PII pre-redaction.',
} as const;

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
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

export async function testConnection(): Promise<boolean> {
  if (!db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on nonexistent test/connection confirms live server reachability
    return true;
  }
}

if (typeof window !== 'undefined' && db) {
  setTimeout(() => {
    void testConnection();
  }, 1500);
}

export function subscribeFirebaseAuth(callback: (user: User | null) => void): () => void {
  if (!auth) {
    try {
      callback(null);
    } catch {
      // ignore subscriber errors
    }
    return () => {};
  }
  try {
    return onAuthStateChanged(auth, callback, () => callback(null));
  } catch {
    callback(null);
    return () => {};
  }
}

export async function signInWithGoogleAccount(locale: VeklomLocale): Promise<User> {
  if (!auth || !db || !googleProvider) {
    throw new Error(
      firebaseInitError ||
        'Cloud Auth is unavailable in this restricted browser context.',
    );
  }
  const cred = await signInWithPopup(auth, googleProvider);
  const u = cred.user;
  const userPath = `users/${u.uid}`;
  try {
    await setDoc(
      doc(db, 'users', u.uid),
      {
        uid: u.uid,
        displayName: (u.displayName || 'VEKLOM Operator').slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
        email: (u.email || 'operator@veklom.local').slice(0, BLUEPRINT_LIMITS.EMAIL_MAX),
        locale,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      {merge: false},
    );
  } catch {
    // Existing profile doc cannot overwrite createdAt; safely ignore create-conflict on repeat sign-in
    void userPath;
  }
  return u;
}

export async function signOutFirebaseAccount(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export async function listUserCloudWorkspaces(): Promise<CloudWorkspaceRecord[]> {
  if (!auth || !db) return [];
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'workspaces';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || uid),
        title: String(data.title || 'Untitled Workspace'),
        cartridgeId: String(data.cartridgeId || 'custom'),
        code: String(data.code || ''),
        draftingGrid: (data.draftingGrid || 'none') as CloudWorkspaceRecord['draftingGrid'],
        authorityMode: (data.authorityMode || 'studio') as CloudWorkspaceRecord['authorityMode'],
        locale: (data.locale === 'fr-CA' ? 'fr-CA' : 'en-CA') as VeklomLocale,
        epoch: Number(data.epoch || 0),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserCloudWorkspace(input: {
  title: string;
  cartridgeId: string;
  code: string;
  draftingGrid: CloudWorkspaceRecord['draftingGrid'];
  authorityMode: CloudWorkspaceRecord['authorityMode'];
  locale: VeklomLocale;
  epoch: number;
}): Promise<string> {
  if (!auth || !db) {
    throw new Error('Cloud Workspaces unavailable in this restricted browser context.');
  }
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in with Google to save Cloud Workspaces.');
  const path = 'workspaces';
  const safeTitle = (input.title.trim() || 'VEKLOM Snapshot').slice(0, BLUEPRINT_LIMITS.TITLE_MAX);
  const safeCartridge = (input.cartridgeId.replace(/[^a-zA-Z0-9_-]/g, '') || 'custom').slice(
    0,
    BLUEPRINT_LIMITS.CARTRIDGE_ID_MAX,
  );
  const safeCode = input.code.slice(0, BLUEPRINT_LIMITS.CODE_MAX);
  if (!safeCode.trim()) throw new Error('Workspace code cannot be empty.');

  try {
    const ref = await addDoc(collection(db, path), {
      ownerId: uid,
      title: safeTitle,
      cartridgeId: safeCartridge,
      code: safeCode,
      draftingGrid: input.draftingGrid,
      authorityMode: input.authorityMode,
      locale: input.locale,
      epoch: Math.max(0, Math.floor(Number(input.epoch) || 0)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserCloudWorkspace(workspaceId: string): Promise<void> {
  if (!auth || !db) return;
  const uid = auth.currentUser?.uid;
  if (!uid || !BLUEPRINT_LIMITS.ID_PATTERN.test(workspaceId)) return;
  const path = `workspaces/${workspaceId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
