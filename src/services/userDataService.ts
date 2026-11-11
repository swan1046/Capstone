import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';

export interface SavedDiagnosticCase {
  id: string;
  userId: string;
  assetId: string;
  serialNumber?: string;
  firmware?: string;
  errorCode?: string;
  reportedProblem?: string;
  technicianNotes?: string;
  topCause?: string;
  isEscalation?: boolean;
  clearedTests?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SavedUserWorkOrder {
  id: string;
  userId: string;
  workOrderId: string;
  assetId: string;
  errorCode?: string;
  failedComponent?: string;
  rootCause?: string;
  techFindings?: string;
  status?: string;
  firstTimeFix?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedTaggedOutModule {
  id: string;
  userId: string;
  assetId: string;
  serialNumber?: string;
  reason: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------
// Diagnostic Cases
// ----------------------------------------------------

export async function saveDiagnosticCase(
  userId: string,
  data: Omit<SavedDiagnosticCase, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const caseId = data.id || `case-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();
  const caseDocRef = doc(db, 'users', userId, 'diagnosticCases', caseId);

  const newDoc: SavedDiagnosticCase = {
    id: caseId,
    userId,
    assetId: data.assetId,
    serialNumber: data.serialNumber || '',
    firmware: data.firmware || '',
    errorCode: data.errorCode || 'NONE',
    reportedProblem: data.reportedProblem || '',
    technicianNotes: data.technicianNotes || '',
    topCause: data.topCause || '',
    isEscalation: !!data.isEscalation,
    clearedTests: data.clearedTests || [],
    createdAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(caseDocRef, newDoc);
    return caseId;
  } catch (err) {
    console.error('Failed to save diagnostic case:', err);
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}/diagnosticCases/${caseId}`);
  }
}

export async function deleteDiagnosticCase(userId: string, caseId: string): Promise<void> {
  const caseDocRef = doc(db, 'users', userId, 'diagnosticCases', caseId);
  try {
    await deleteDoc(caseDocRef);
  } catch (err) {
    console.error('Failed to delete diagnostic case:', err);
    handleFirestoreError(err, OperationType.DELETE, `users/${userId}/diagnosticCases/${caseId}`);
  }
}

export function subscribeDiagnosticCases(
  userId: string,
  onUpdate: (cases: SavedDiagnosticCase[]) => void
): Unsubscribe {
  const casesCollection = collection(db, 'users', userId, 'diagnosticCases');
  const q = query(casesCollection, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SavedDiagnosticCase[] = [];
      snapshot.forEach((d) => items.push(d.data() as SavedDiagnosticCase));
      onUpdate(items);
    },
    (err) => {
      console.error('Failed to subscribe to diagnostic cases:', err);
      handleFirestoreError(err, OperationType.LIST, `users/${userId}/diagnosticCases`);
    }
  );
}

// ----------------------------------------------------
// Tagged Out Modules
// ----------------------------------------------------

export async function saveTaggedOutModule(
  userId: string,
  data: {
    assetId: string;
    serialNumber?: string;
    reason: string;
    active: boolean;
  }
): Promise<string> {
  const tagId = `tag-${data.assetId.replace(/[^a-zA-Z0-9]/g, '_')}`;
  const now = new Date().toISOString();
  const tagDocRef = doc(db, 'users', userId, 'taggedOutModules', tagId);

  const docData: SavedTaggedOutModule = {
    id: tagId,
    userId,
    assetId: data.assetId,
    serialNumber: data.serialNumber || '',
    reason: data.reason,
    active: data.active,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(tagDocRef, docData);
    return tagId;
  } catch (err) {
    console.error('Failed to save tagged-out module status:', err);
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}/taggedOutModules/${tagId}`);
  }
}

export async function removeTaggedOutModule(userId: string, tagId: string): Promise<void> {
  const tagDocRef = doc(db, 'users', userId, 'taggedOutModules', tagId);
  try {
    await deleteDoc(tagDocRef);
  } catch (err) {
    console.error('Failed to remove tag-out:', err);
    handleFirestoreError(err, OperationType.DELETE, `users/${userId}/taggedOutModules/${tagId}`);
  }
}

export function subscribeTaggedOutModules(
  userId: string,
  onUpdate: (modules: SavedTaggedOutModule[]) => void
): Unsubscribe {
  const colRef = collection(db, 'users', userId, 'taggedOutModules');
  const q = query(colRef, orderBy('updatedAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SavedTaggedOutModule[] = [];
      snapshot.forEach((d) => items.push(d.data() as SavedTaggedOutModule));
      onUpdate(items);
    },
    (err) => {
      console.error('Failed to subscribe to tagged-out modules:', err);
      handleFirestoreError(err, OperationType.LIST, `users/${userId}/taggedOutModules`);
    }
  );
}

// ----------------------------------------------------
// Work Orders
// ----------------------------------------------------

export async function saveUserWorkOrder(
  userId: string,
  data: Omit<SavedUserWorkOrder, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const woId = data.id || `wo-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date().toISOString();
  const woDocRef = doc(db, 'users', userId, 'workOrders', woId);

  const docData: SavedUserWorkOrder = {
    id: woId,
    userId,
    workOrderId: data.workOrderId || `WO-BENCH-${Math.floor(1000 + Math.random() * 9000)}`,
    assetId: data.assetId,
    errorCode: data.errorCode || 'NONE',
    failedComponent: data.failedComponent || '',
    rootCause: data.rootCause || '',
    techFindings: data.techFindings || '',
    status: data.status || 'Active On Bench',
    firstTimeFix: data.firstTimeFix || 'Y',
    createdAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(woDocRef, docData);
    return woId;
  } catch (err) {
    console.error('Failed to save user work order:', err);
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}/workOrders/${woId}`);
  }
}

export function subscribeUserWorkOrders(
  userId: string,
  onUpdate: (workOrders: SavedUserWorkOrder[]) => void
): Unsubscribe {
  const colRef = collection(db, 'users', userId, 'workOrders');
  const q = query(colRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SavedUserWorkOrder[] = [];
      snapshot.forEach((d) => items.push(d.data() as SavedUserWorkOrder));
      onUpdate(items);
    },
    (err) => {
      console.error('Failed to subscribe to user work orders:', err);
      handleFirestoreError(err, OperationType.LIST, `users/${userId}/workOrders`);
    }
  );
}

// ----------------------------------------------------
// Bench Sessions (History of Bench Work with Generated Questions)
// ----------------------------------------------------

export interface SavedBenchSession {
  id: string;
  userId: string;
  date: string;
  jobTitle: string;
  questionsGenerated: string[];
  questionsSummary: string;
  assetId?: string;
  errorCode?: string;
  reportedProblem?: string;
  topCause?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export async function saveBenchSession(
  userId: string,
  data: Omit<SavedBenchSession, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const sessionId = data.id || `session-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();
  const sessionDocRef = doc(db, 'users', userId, 'benchSessions', sessionId);

  const docData: SavedBenchSession = {
    id: sessionId,
    userId,
    date: data.date || now,
    jobTitle: data.jobTitle || 'Biomedical Equipment Technician (BMET II)',
    questionsGenerated: data.questionsGenerated || [],
    questionsSummary: data.questionsSummary || '',
    assetId: data.assetId || '',
    errorCode: data.errorCode || 'NONE',
    reportedProblem: data.reportedProblem || '',
    topCause: data.topCause || '',
    notes: data.notes || '',
    createdAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(sessionDocRef, docData);
    return sessionId;
  } catch (err) {
    console.error('Failed to save bench session:', err);
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}/benchSessions/${sessionId}`);
  }
}

export async function deleteBenchSession(userId: string, sessionId: string): Promise<void> {
  const sessionDocRef = doc(db, 'users', userId, 'benchSessions', sessionId);
  try {
    await deleteDoc(sessionDocRef);
  } catch (err) {
    console.error('Failed to delete bench session:', err);
    handleFirestoreError(err, OperationType.DELETE, `users/${userId}/benchSessions/${sessionId}`);
  }
}

export function subscribeBenchSessions(
  userId: string,
  onUpdate: (sessions: SavedBenchSession[]) => void
): Unsubscribe {
  const colRef = collection(db, 'users', userId, 'benchSessions');
  const q = query(colRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SavedBenchSession[] = [];
      snapshot.forEach((d) => items.push(d.data() as SavedBenchSession));
      onUpdate(items);
    },
    (err) => {
      console.error('Failed to subscribe to bench sessions:', err);
      handleFirestoreError(err, OperationType.LIST, `users/${userId}/benchSessions`);
    }
  );
}

