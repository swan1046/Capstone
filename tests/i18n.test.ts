// Fails when any English text the technician can see has no Spanish translation.
//
// English is the source language and translate() falls back to English when the dictionary has no
// entry, so a new English string would otherwise appear silently inside the Spanish interface.
// Three sweeps cover the three places screen text comes from:
//   1. literal strings written in the components and passed to t(...)
//   2. the synthetic service guide, glossary and job model (step names, PVT checks)
//   3. everything the diagnostic engine returns, for every pump x every event code x sample reports
// Run with: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { translate } from '../src/i18n/LanguageContext.tsx';
import { ES } from '../src/i18n/es.ts';
import { BANNED_ES, TERMINOLOGY } from '../src/i18n/terminology.ts';
import { GLOSSARY, GLOSSARY_ES } from '../src/data/glossary.ts';
import { CALIBRATION_RULE, FAULT_TREES, GENERAL_SAFETY_RULES, GUIDE_SPECS } from '../src/data/troubleshootingGuide.ts';
import { PVT_CHECKS, STEPS } from '../src/job/jobModel.ts';
import { runDiagnosis } from '../src/services/diagnosticEngine.ts';
import type { DiagnosticReport, TriageReport } from '../src/types/index.ts';
import assetsData from '../src/data/assets.json' with { type: 'json' };
import errorCodesData from '../src/data/errorCodes.json' with { type: 'json' };
import partsData from '../src/data/parts.json' with { type: 'json' };
import repairsData from '../src/data/repairs.json' with { type: 'json' };

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Text that is the same in both languages (units, codes, product names). */
const SAME_IN_BOTH = new Set(['2 min', '10.0 g ± 5%', '9.0 ± 1.5 psi', 'PVT', 'Flo-Stop', 'Firmware', 'Fault Finder']);

/** True when the string is an identifier, number, date or code rather than words to translate. */
function isNotProse(s: string): boolean {
  const t = s.trim();
  if (!t) return true;
  if (!/[A-Za-z]{2,}/.test(t)) return true; // numbers, dates, symbols
  if (/^(EV|PM|WO|SYN-P|SN)[-\w.]*$/i.test(t)) return true; // event codes, asset / WO / part IDs
  if (/^[A-Z0-9][\w.-]*\d[\w.-]*$/.test(t)) return true; // firmware versions, serials
  return false;
}

function missing(strings: Iterable<string>): string[] {
  const out = new Set<string>();
  for (const s of strings) {
    if (isNotProse(s) || SAME_IN_BOTH.has(s)) continue;
    if (translate('es', s) === s) out.add(s);
  }
  return [...out].sort();
}

const report = (label: string, list: string[]) =>
  assert.deepEqual(list, [], `${list.length} ${label} have no Spanish entry in src/i18n/es.ts:\n  - ${list.join('\n  - ')}`);

/**
 * Fields the screens pass through t(). The sweep reads only these, so IDs, dates, keyword lists used
 * for matching, and record free text (which stays as the technician wrote it) are not flagged.
 */
const SHOWN_FIELDS = new Set([
  'adjustment_rationale', 'description', 'failed_component', 'instruction', 'message', 'name', 'quickCheck', 'repair_action',
  'root_cause', 'subsystem', 'title', 'threshold_spec', 'trap_name', 'prevention_rule', 'nextStepInstruction', 'timeEstimate',
  'topCause', 'label', 'hint', 'spec', 'test', 'category', 'action', 'repair_steps', 'clinicalQuestions', 'questionsGenerated',
  'postRepairTests', 'failed_component_name',
]);
function* strings(v: unknown, key = '', shown = false): Generator<string> {
  if (typeof v === 'string') {
    if (shown) yield v;
  } else if (Array.isArray(v)) for (const x of v) yield* strings(x, key, shown);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) yield* strings(x, k, SHOWN_FIELDS.has(k));
}

test('every t("…") literal in the components has a Spanish entry', () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(f.name) && !p.includes(`${path.sep}i18n${path.sep}`)) files.push(p);
    }
  };
  walk(path.join(root, 'src'));
  const literals: string[] = [];
  const re = /\bt\(\s*(['"])((?:\\.|(?!\1).)*)\1/g;
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(re)) literals.push(m[2].replace(/\\(['"\\])/g, '$1'));
    // Labels handed to t() through a variable: step names passed as `next="…"`.
    for (const m of src.matchAll(/\bnext="([^"]+)"/g)) literals.push(m[1]);
  }
  assert.ok(literals.length > 150, `expected to find the app's t() calls, found ${literals.length}`);
  report('component strings', missing(literals));
});

test('service guide, parts, event codes and job steps have Spanish entries', () => {
  const data = [GUIDE_SPECS, FAULT_TREES, STEPS, PVT_CHECKS, errorCodesData, partsData];
  const shown = [CALIBRATION_RULE, ...GENERAL_SAFETY_RULES, ...data.flatMap((d) => [...strings(d)])];
  // Guide tab labels and fault-tree post-repair tests
  report('guide/data strings', missing(shown));
  // Failed components and repair actions from the work orders are shown on the escalation screen.
  const wo = (repairsData as Array<Record<string, string>>).flatMap((r) => [r.failed_component, r.repair_action, r.root_cause, r.subsystem]);
  report('work-order labels', missing(wo.filter(Boolean)));
});

/**
 * The engine text the Diagnose, Repair and Close screens show (mirrors src/job/steps.tsx).
 * Kept explicit so internal fields the screens never show (trap descriptions, the escalation
 * mandate text) don't count as missing.
 */
function shownEngineText(r: ReturnType<typeof runDiagnosis>): string[] {
  if ('isTriageMode' in r && r.isTriageMode) {
    const tr = r as TriageReport;
    return [
      ...tr.intakeChecklist.flatMap((c) => [c.title, c.instruction, c.timeEstimate]),
      ...tr.clinicalQuestions,
      ...(tr.commonCausesWhenNone ?? []).flatMap((c) => [c.root_cause, c.quickCheck]),
      tr.nextStepInstruction,
    ];
  }
  const d = r as DiagnosticReport;
  const rankings = (d.assetAdjustedRankings?.length ? d.assetAdjustedRankings : d.rankings).slice(0, 4);
  const plan = d.topCauseActionPlan;
  const part = plan.parts[0] || plan.nextPartIfFails;
  return [
    ...rankings.flatMap((c) => [c.root_cause, c.failed_component, c.adjustment_rationale ?? '']),
    d.intakeConflict?.hasConflict ? d.intakeConflict.message : '',
    d.potentialSavings?.message ?? '',
    ...d.misdiagnosisTraps.flatMap((t) => [t.trap_name, t.prevention_rule]),
    ...d.diagnosticSteps.flatMap((s) => [s.title, s.instruction, s.threshold_spec ?? '']),
    part?.description ?? '',
    ...(d.escalation.triggered ? [d.escalation.subsystem, ...plan.repair_steps.slice(1), ...d.escalation.repairs.flatMap((w) => [w.failed_component, w.repair_action || w.root_cause])] : []),
  ];
}

test('everything the diagnostic engine shows has a Spanish entry', () => {
  const codes = ['NONE', ...(errorCodesData as Array<{ error_code: string }>).map((c) => c.error_code)];
  const reports = ['', 'Pump not working, pulled from room', 'Door will not latch', 'cracked bezel', 'keypad keys unresponsive', 'display segments missing', 'channel error, module not recognized', 'Air-in-line alarm with a primed set'];
  const seen: string[] = [];
  let runs = 0;
  for (const a of assetsData as Array<{ asset_id: string; firmware_version: string }>) {
    for (const errorCode of codes) {
      for (const reportedProblem of reports) {
        seen.push(...shownEngineText(runDiagnosis({ model: '8100', firmware: a.firmware_version, errorCode, reportedProblem, assetId: a.asset_id })));
        runs++;
      }
    }
  }
  assert.ok(runs > 1000, `expected a full sweep, ran ${runs}`);
  report('engine strings', missing(seen));
});

test('glossary has a Spanish entry for every term', () => {
  assert.deepEqual(Object.keys(GLOSSARY_ES).sort(), Object.keys(GLOSSARY).sort());
});

test('approved terminology is used consistently in the Spanish text', () => {
  const spanish = [...Object.values(ES), ...Object.values(GLOSSARY_ES).flatMap((g) => [g.term, g.text])].join('\n');
  const found = BANNED_ES.filter(({ pattern }) => pattern.test(spanish)).map(({ pattern, use }) => `${pattern} → use ${use}`);
  assert.deepEqual(found, [], `Spanish text uses unapproved wording:\n  - ${found.join('\n  - ')}`);
  for (const term of TERMINOLOGY) assert.ok(term.en && term.es, 'each terminology entry needs English and Spanish');
});
