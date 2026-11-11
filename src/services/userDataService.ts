import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  getDocs,
  writeBatch,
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
    // Delete the case and every History (bench session) entry linked to it in one atomic batch,
    // so History never shows a session whose case no longer exists.
    const linkedSessions = await getDocs(
      query(collection(db, 'users', userId, 'benchSessions'), where('caseId', '==', caseId))
    );
    const batch = writeBatch(db);
    batch.delete(caseDocRef);
    linkedSessions.forEach((s) => batch.delete(s.ref));
    await batch.commit();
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
  caseId?: string; // reference -> users/{userId}/diagnosticCases/{caseId}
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
    ...(data.caseId ? { caseId: data.caseId } : {}),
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


// ----------------------------------------------------
// Save a diagnostic case and its History entry together
// ----------------------------------------------------

/**
 * Writes the diagnostic case and its linked bench session (History entry) in a single
 * atomic batch. Either both documents are saved or neither is, and the session carries
 * `caseId` so the two stay connected (used for cascade delete).
 */
export async function saveDiagnosticCaseWithSession(
  userId: string,
  caseData: Omit<SavedDiagnosticCase, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  sessionData: Omit<SavedBenchSession, 'id' | 'userId' | 'caseId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const now = new Date().toISOString();
  const suffix = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const caseId = `case-${suffix}`;
  const sessionId = `session-${suffix}`;

  const caseDoc: SavedDiagnosticCase = {
    id: caseId,
    userId,
    assetId: caseData.assetId,
    serialNumber: caseData.serialNumber || '',
    firmware: caseData.firmware || '',
    errorCode: caseData.errorCode || 'NONE',
    reportedProblem: caseData.reportedProblem || '',
    technicianNotes: caseData.technicianNotes || '',
    topCause: caseData.topCause || '',
    isEscalation: !!caseData.isEscalation,
    clearedTests: caseData.clearedTests || [],
    createdAt: now,
    updatedAt: now,
  };

  const sessionDoc: SavedBenchSession = {
    id: sessionId,
    userId,
    caseId,
    date: sessionData.date || now,
    jobTitle: sessionData.jobTitle || 'Biomedical Equipment Technician (BMET II)',
    questionsGenerated: sessionData.questionsGenerated || [],
    questionsSummary: sessionData.questionsSummary || '',
    assetId: sessionData.assetId || '',
    errorCode: sessionData.errorCode || 'NONE',
    reportedProblem: sessionData.reportedProblem || '',
    topCause: sessionData.topCause || '',
    notes: sessionData.notes || '',
    createdAt: now,
    updatedAt: now,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', userId, 'diagnosticCases', caseId), caseDoc);
    batch.set(doc(db, 'users', userId, 'benchSessions', sessionId), sessionDoc);
    await batch.commit();
    return caseId;
  } catch (err) {
    console.error('Failed to save diagnostic case and bench session:', err);
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}/diagnosticCases/${caseId}`);
  }
}
