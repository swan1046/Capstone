import { ConnectedPump } from '../services/usbDevice.ts';
import { DiagnosticReport, TriageReport } from '../types/index.ts';
import { GUIDE_SPECS } from '../data/troubleshootingGuide.ts';

export type StepId = 'connect' | 'intake' | 'diagnose' | 'repair' | 'verify' | 'close';

export const STEPS: Array<{ id: StepId; label: string; hint: string }> = [
  { id: 'connect', label: 'Connect', hint: 'Plug in the pump' },
  { id: 'intake', label: 'Intake', hint: 'What was reported' },
  { id: 'diagnose', label: 'Diagnose', hint: 'Likely causes' },
  { id: 'repair', label: 'Repair', hint: 'Ordered checks' },
  { id: 'verify', label: 'Verify', hint: 'PVT before release' },
  { id: 'close', label: 'Close out', hint: 'Outcome and save' },
];

export type StepResult = 'fixed' | 'not_fixed';
export type PvtResult = 'pass' | 'fail';
export type Outcome = 'returned' | 'tagged_out' | 'escalated';

export interface Job {
  id: string;
  startedAt: string;
  current: StepId;
  targetAssetId?: string; // set when the job was started from the queue
  pump: ConnectedPump | null;
  unidentified: boolean; // technician chose to continue without an asset ID
  errorCode: string;
  reportedProblem: string;
  benchNotes: string;
  report: DiagnosticReport | TriageReport | null;
  stepResults: Record<number, StepResult>;
  pvt: Record<string, PvtResult>;
  pressurePsi: string;
  weightGrams: string;
  outcome?: Outcome;
  savedAt?: string;
}

export function newJob(targetAssetId?: string): Job {
  return {
    id: `job-${Date.now()}`,
    startedAt: new Date().toISOString(),
    current: 'connect',
    targetAssetId,
    pump: null,
    unidentified: false,
    errorCode: 'NONE',
    reportedProblem: '',
    benchNotes: '',
    report: null,
    stepResults: {},
    pvt: {},
    pressurePsi: '',
    weightGrams: '',
  };
}

// --- PVT checks (from the synthetic service guide) -------------------------

export interface PvtCheck {
  key: string;
  label: string;
  spec: string;
  numeric?: { unit: string; min: number; max: number; field: 'pressurePsi' | 'weightGrams' };
}

export const PVT_CHECKS: PvtCheck[] = [
  { key: 'rate', label: 'Rate accuracy (gravimetric)', spec: GUIDE_SPECS[0].spec, numeric: { unit: 'g', min: 9.5, max: 10.5, field: 'weightGrams' } },
  { key: 'pressure', label: 'Patient-side occlusion pressure', spec: GUIDE_SPECS[1].spec, numeric: { unit: 'psi', min: 7.5, max: 10.5, field: 'pressurePsi' } },
  { key: 'fluid', label: 'Fluid-side occlusion', spec: GUIDE_SPECS[2].spec },
  { key: 'air', label: 'Air-in-line sensor', spec: GUIDE_SPECS[3].spec },
  { key: 'door', label: 'Door ajar / Flo-Stop sensors', spec: GUIDE_SPECS[4].spec },
  { key: 'functional', label: 'Display, alarm, keypad, IUI connectors', spec: GUIDE_SPECS[5].spec },
  { key: 'electrical', label: 'Electrical safety', spec: GUIDE_SPECS[6].spec },
];

export function pvtStatus(job: Job): { done: number; total: number; failed: boolean; allPassed: boolean } {
  const results = PVT_CHECKS.map((c) => job.pvt[c.key]);
  const done = results.filter(Boolean).length;
  const failed = results.includes('fail');
  return { done, total: PVT_CHECKS.length, failed, allPassed: done === PVT_CHECKS.length && !failed };
}

export const isTriage = (r: Job['report']): r is TriageReport => !!r && r.isTriageMode === true;
export const isEscalated = (r: Job['report']) => !!r && !isTriage(r) && (r as DiagnosticReport).escalation.triggered;

/** Steps skipped by the job's path (escalation skips repair and verify). */
export function skippedSteps(job: Job): StepId[] {
  return isEscalated(job.report) ? ['repair', 'verify'] : [];
}

/** How far the technician may navigate back/forward with the stepper. */
export function reachableSteps(job: Job): Set<StepId> {
  const s = new Set<StepId>(['connect']);
  if (job.pump || job.unidentified) s.add('intake');
  if (job.report) s.add('diagnose');
  if (job.report && !isTriage(job.report) && !isEscalated(job.report)) s.add('repair');
  if (Object.values(job.stepResults).includes('fixed')) s.add('verify');
  if (job.outcome) s.add('close');
  return s;
}

// --- Persistence (per-device convenience; the saved record lives in Firestore)

const KEY = 'faultfinder.activeJob.v1';

export function loadJob(): Job | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Job) : null;
  } catch {
    return null;
  }
}

export function storeJob(job: Job | null) {
  try {
    if (job) localStorage.setItem(KEY, JSON.stringify(job));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable (private mode) — the job simply is not restored */
  }
}
