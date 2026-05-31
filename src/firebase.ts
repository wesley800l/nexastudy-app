import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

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
    }[] | null;
  };
}

let app: any = null;
let db: any = null;
let auth: any = null;
let isFirebaseReady = false;

// Only initialize if we have valid credentials
if (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== "") {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    auth = getAuth(app);
    isFirebaseReady = true;
    console.log("🔥 Firebase initialized successfully inside modern React client.");
  } catch (error) {
    console.error("❌ Firebase fails to boot up:", error);
  }
} else {
  console.warn("⚠️ Firebase credentials are empty placeholders. Operating in local-first secure offline mode. Connect Cloud sync once visual onboarding is accepted.");
}

export type FirestoreErrorSubscriber = (error: string, op: OperationType, path: string | null) => void;
const subscribers = new Set<FirestoreErrorSubscriber>();

export function subscribeFirestoreError(sub: FirestoreErrorSubscriber) {
  subscribers.add(sub);
  return () => {
    subscribers.delete(sub);
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: errorMessage,
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo: auth?.currentUser?.providerData?.map((provider: any) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));

  // Notify registered UI error handlers
  subscribers.forEach((sub) => {
    try {
      sub(errorMessage, operationType, path);
    } catch (e) {
      console.error("Failed to notify Firestore error subscriber:", e);
    }
  });
}

export { db, auth, isFirebaseReady };

