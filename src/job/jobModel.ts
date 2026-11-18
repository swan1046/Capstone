import { ConnectedPump } from '../services/usbDevice.ts';
import { DiagnosticReport, TriageReport } from '../types/index.ts';
import { GUIDE_SPECS } from '../data/troubleshootingGuide.ts';
import type { GlossaryKey } from '../data/glossary.ts';

export type StepId = 'connect' | 'intake' | 'diagnose' | 'repair' | 'verify' | 'close';

export const STEPS: Array<{ id: StepId; label: string; hint: string }> = [
  { id: 'connect', label: 'Connect pump', hint: 'Plug in or enter the ID' },
  { id: 'intake', label: 'Describe problem', hint: 'Event code and report' },
  { id: 'diagnose', label: 'Diagnose', hint: 'See likely causes' },
  { id: 'repair', label: 'Repair', hint: 'Work through the checks' },
  { id: 'verify', label: 'Verify (PVT)', hint: 'Safety tests before release' },
  { id: 'close', label: 'Close out', hint: 'Record outcome and save' },
];

/** The step after this one, for "Next:" labels. */
export const nextStepLabel = (id: StepId) => STEPS[STEPS.findIndex((s) => s.id === id) + 1]?.label;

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
  term?: GlossaryKey;
  numeric?: { unit: string; min: number; max: number; field: 'pressurePsi' | 'weightGrams' };
}

export const PVT_CHECKS: PvtCheck[] = [
  { key: 'rate', term: 'gravimetric', label: 'Rate accuracy (gravimetric)', spec: GUIDE_SPECS[0].spec, numeric: { unit: 'g', min: 9.5, max: 10.5, field: 'weightGrams' } },
  { key: 'pressure', term: 'occlusion', label: 'Patient-side occlusion pressure', spec: GUIDE_SPECS[1].spec, numeric: { unit: 'psi', min: 7.5, max: 10.5, field: 'pressurePsi' } },
  { key: 'fluid', term: 'occlusion', label: 'Fluid-side occlusion', spec: GUIDE_SPECS[2].spec },
  { key: 'air', term: 'airInLine', label: 'Air-in-line sensor', spec: GUIDE_SPECS[3].spec },
  { key: 'door', term: 'floStop', label: 'Door ajar / Flo-Stop sensors', spec: GUIDE_SPECS[4].spec },
  { key: 'functional', term: 'iui', label: 'Display, alarm, keypad, IUI connectors', spec: GUIDE_SPECS[5].spec },
  { key: 'electrical', term: 'electrical', label: 'Electrical safety', spec: GUIDE_SPECS[6].spec },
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
