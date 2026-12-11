import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  Firestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';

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
  projectId: string;
}

const apiKey = import.meta.env.VITE_FIREBASE_API_KEY || '';
const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'app-aistudio-2026';

export const firebaseConfig = {
  apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
  projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${projectId}.firebasestorage.app`,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured = Boolean(apiKey && apiKey.trim().length > 0);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  db = getFirestore(app);
}

export { app, db };

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    projectId,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

export async function testConnection(): Promise<{ ok: boolean; error?: string }> {
  if (!db) {
    return {
      ok: false,
      error: 'VITE_FIREBASE_API_KEY não configurada no ambiente.',
    };
  }
  try {
    await getDocFromServer(doc(db, 'config_bot', 'radar'));
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      return { ok: false, error: 'Cliente offline ou configuração do Firebase inválida.' };
    }
    if (message.includes('permission') || message.includes('PERMISSION_DENIED')) {
      handleFirestoreError(error, OperationType.GET, 'config_bot/radar');
      return { ok: false, error: 'Permissão negada no Firestore (verifique firestore.rules).' };
    }
    return { ok: true };
  }
}

export function signalStopRadarOnUnload(): void {
  if (!isFirebaseConfigured || !apiKey) return;
  const endpoint = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/config_bot/radar?updateMask.fieldPaths=ativo&key=${encodeURIComponent(apiKey)}`;
  try {
    fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          ativo: { booleanValue: false },
        },
      }),
      keepalive: true,
    }).catch(() => {
      // Ignore network errors during unload
    });
  } catch {
    // Ignore unload errors
  }
}
