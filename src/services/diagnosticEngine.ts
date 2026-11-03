import assetsData from '../data/assets.json';
import errorCodesData from '../data/errorCodes.json';
import partsData from '../data/parts.json';
import repairsData from '../data/repairs.json';
import {
  FAULT_TREES,
  GENERAL_SAFETY_RULES,
  GUIDE_SPECS,
  getMatchingFaultTree,
  FaultTreeSection,
} from '../data/troubleshootingGuide.ts';
import {
  Asset,
  DeviceModel,
  DiagnosticCaseInput,
  DiagnosticReport,
  ErrorCodeInfo,
  EscalationAlert,
  MisdiagnosisTrap,
  PartItem,
  PartRecommendation,
  RootCauseRanking,
  SubsystemType,
  TestStep,
  TriageReport,
  WorkOrder,
  FirmwareAdjustedRankingInfo,
} from '../types/index.ts';

const assets: Asset[] = assetsData as unknown as Asset[];
const errorCodes: ErrorCodeInfo[] = errorCodesData as unknown as ErrorCodeInfo[];
const parts: PartItem[] = (partsData as Array<Record<string, string>>).map((p) => ({
  part_number: p.part_number,
  device_model: (p.device_model || '8100') as DeviceModel,
  description: p.description,
  category: p.category as PartItem['category'],
  unit_cost_usd: parseFloat(p.unit_cost_usd) || 0,
  lead_time_days: parseInt(p.lead_time_days, 10) || 0,
  in_stock_qty: parseInt(p.in_stock_qty, 10) || 0,
}));
const repairs: WorkOrder[] = repairsData as unknown as WorkOrder[];

// Pre-index repairs by asset ID and sort chronologically for fast repeat failure analysis
export const repairsByAsset: Record<string, WorkOrder[]> = {};
repairs.forEach((r) => {
  if (!repairsByAsset[r.asset_id]) repairsByAsset[r.asset_id] = [];
  repairsByAsset[r.asset_id].push(r);
});
Object.values(repairsByAsset).forEach((list) => {
  list.sort((a, b) => a.date_reported.localeCompare(b.date_reported));
});

export { assets, errorCodes, parts, repairs };

export const HISTORICAL_ROOT_CAUSES = new Set<string>([
  'Patient-side pressure sensor drift',
  'Fluid-side pressure sensor drift',
  'Patient-side pressure sensor failure',
  'Physical damage - bezel / door',
  'Door sensor wear',
  'Module latch binding',
  'Air-in-line sensor contamination',
  'IUI connector corrosion',
  'Keypad wear',
  'Display failure',
  'Pumping mechanism wear',
  'No fault found - set / use related',
]);

export function isHistoricalRootCause(cause: string): boolean {
  if (!cause) return false;
  return HISTORICAL_ROOT_CAUSES.has(cause.trim());
}

export function getCalibrationAndPostRepairTestsForPart(partNumber: string): {
  calibrations: string[];
  postRepairTests: string[];
} {
  const pn = (partNumber || '').toUpperCase().trim();

  switch (pn) {
    case 'SYN-P-1030': // Patient-side pressure sensor
      return {
        calibrations: ['Pressure calibration'],
        postRepairTests: [
          'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)',
          'Fluid-side occlusion test',
          'Rate accuracy verification (gravimetric 10.0 g ± 5%)',
          'Electrical safety test',
        ],
      };

    case 'SYN-P-1031': // Fluid-side pressure sensor
      return {
        calibrations: ['Pressure calibration'],
        postRepairTests: [
          'Fluid-side occlusion test',
          'Patient-side occlusion pressure verification',
          'Rate accuracy verification (gravimetric)',
          'Electrical safety test',
        ],
      };

    case 'SYN-P-1040': // Pumping mechanism
      return {
        calibrations: ['Rate calibration'],
        postRepairTests: [
          'Rate accuracy verification (gravimetric 10.0 g ± 5%)',
          'Patient-side occlusion pressure verification',
          'Electrical safety test',
        ],
      };

    case 'SYN-P-1001': // Assy bezel
    case 'SYN-P-1002': // Door assy
      return {
        calibrations: [],
        postRepairTests: [
          'Functional checks (display, alarm, keypad, door, air-in-line, channel ID)',
          'Patient-side occlusion pressure verification',
          'Electrical safety test',
        ],
      };

    case 'SYN-P-1010': // Door sensor assy
      return {
        calibrations: [],
        postRepairTests: [
          'Door ajar / Flo-Stop sensor test',
          'Patient-side occlusion pressure verification',
          'Electrical safety test',
        ],
      };

    case 'SYN-P-1020': // Air-in-line sensor assy
      return {
        calibrations: [],
        postRepairTests: [
          'Air-in-line sensor test (alarm on air, silent on primed set)',
          'Rate accuracy verification (gravimetric)',
          'Electrical safety test',
        ],
      };

    case 'SYN-P-1050': // IUI connector kit
      return {
        calibrations: [],
        postRepairTests: [
          'Channel ID / IUI connector communication test with PC Unit (8015)',
          'Functional checks',
          'Electrical safety test',
        ],
      };

    case 'SYN-P-1060': // Keypad overlay
    case 'SYN-P-1070': // Module latch assy
    case 'SYN-P-1080': // Display assy
      return {
        calibrations: [],
        postRepairTests: [
          'Functional checks (display, alarm, keypad, door, air-in-line, channel ID)',
          'Electrical safety test',
        ],
      };

    default:
      return {
        calibrations: [],
        postRepairTests: ['Functional checks', 'Electrical safety test'],
      };
  }
}

export function getAssetById(assetId: string): Asset | undefined {
  if (!assetId || assetId === 'not provided') return undefined;
  return assets.find((a) => a.asset_id.toUpperCase() === assetId.trim().toUpperCase());
}

export function getPartByNumber(partNumber: string): PartItem | undefined {
  if (!partNumber) return undefined;
  return parts.find((p) => p.part_number.toUpperCase() === partNumber.trim().toUpperCase());
}



export function checkIntakeConflict(
  errorCode: string,
  reportedProblem: string,
  model: DeviceModel = '8100'
): { hasConflict: boolean; message: string } {
  if (!errorCode || errorCode === 'not provided' || errorCode === 'NONE') {
    return { hasConflict: false, message: '' };
  }
  const code = errorCode.toUpperCase().trim();
  const text = (reportedProblem || '').toLowerCase();
  if (!text || text === 'not provided') {
    return { hasConflict: false, message: '' };
  }

  const conflictMessage = "Check intake: description and error code don't match";

  // Conflict 1: EV-140 (Channel communication) with occlusion or delivery text
  if (code === 'EV-140') {
    if (
      text.includes('occlusion') ||
      text.includes('kink') ||
      text.includes('flow rate') ||
      text.includes('under infusion')
    ) {
      return { hasConflict: true, message: conflictMessage };
    }
  }

  // Conflict 2: EV-101 / EV-112 (Occlusion / check set) with non-occlusion symptoms (keypad, communication, display)
  if (code === 'EV-101' || code === 'EV-112') {
    if (
      text.includes('keypad') ||
      text.includes('key stuck') ||
      text.includes('display') ||
      text.includes('channel error') ||
      text.includes('not recognized') ||
      text.includes('iui')
    ) {
      return { hasConflict: true, message: conflictMessage };
    }
  }

  // Conflict 3: EV-124 (Air in line) with keypad, communication, or display text
  if (code === 'EV-124') {
    if (
      text.includes('keypad') ||
      text.includes('key stuck') ||
      text.includes('channel error') ||
      text.includes('not recognized') ||
      text.includes('display')
    ) {
      return { hasConflict: true, message: conflictMessage };
    }
  }

  // Conflict 4: EV-131 (Door open) with channel error / IUI communication text
  if (code === 'EV-131') {
    if (
      text.includes('channel error') ||
      text.includes('not recognized') ||
      text.includes('iui')
    ) {
      return { hasConflict: true, message: conflictMessage };
    }
  }

  // Conflict 5: Syringe codes if typed accidentally
  if (code === 'E-401' || code === 'E-402') {
    if (text.includes('occlusion') || text.includes('kink')) {
      return { hasConflict: true, message: conflictMessage };
    }
  }

  return { hasConflict: false, message: '' };
}

export function mapComponentToSubsystem(component: string): SubsystemType {
  const c = (component || '').toLowerCase();
  // Subsystem mapping: door, bezel, door sensor, and module latch repairs count toward "Pressure / Occlusion" for escalation
  if (
    c.includes('pressure') ||
    c.includes('transducer') ||
    c.includes('occlusion') ||
    c.includes('door') ||
    c.includes('bezel') ||
    c.includes('latch') ||
    c.includes('flo-stop')
  ) {
    return 'Pressure / Occlusion';
  }
  if (
    c.includes('pumping') ||
    c.includes('flow') ||
    c.includes('rate') ||
    c.includes('mechanism')
  ) {
    return 'Flow / Delivery';
  }
  if (c.includes('air-in-line') || c.includes('ail')) {
    return 'Flow / Delivery';
  }
  if (c.includes('keypad')) {
    return 'Keypad';
  }
  if (c.includes('display') || c.includes('housing') || c.includes('case')) {
    return 'Housing / Structure';
  }
  if (
    c.includes('iui') ||
    c.includes('connector') ||
    c.includes('channel') ||
    c.includes('communication') ||
    c.includes('connectivity')
  ) {
    return 'Connectivity';
  }
  return 'Use Error / None';
}

export function isVagueInput(reportedProblem: string, errorCode: string): boolean {
  const normProblem = (reportedProblem || '').toLowerCase().trim();
  const normCode = (errorCode || '').toUpperCase().trim();

  const isNoCode =
    !normCode ||
    normCode === 'NONE' ||
    normCode === 'NOT PROVIDED' ||
    normCode === 'NO CODE' ||
    normCode === 'UNKNOWN';

  const vaguePhrases = [
    'broken',
    'broken pls fix',
    'broken please fix',
    'pls fix',
    'please fix',
    'pump not working',
    'not working',
    'pulled from room',
    'needs check',
    'check pump',
    'error on screen',
    'beeping',
    'stopped working',
    'stopped',
    'service required',
    'wont start',
    'won\'t start',
    'wont run',
    'won\'t run',
  ];

  const hasVaguePhrase = vaguePhrases.some((phrase) => normProblem.includes(phrase));
  const isExtremelyShort = normProblem.length > 0 && normProblem.length < 25;

  return isNoCode && (hasVaguePhrase || isExtremelyShort || !normProblem);
}

export function runTriage(input: DiagnosticCaseInput): TriageReport {
  const model: DeviceModel = '8100';
  const assetId = input.assetId?.trim() ? input.assetId.trim() : 'not provided';
  const firmware = input.firmware?.trim() ? input.firmware.trim() : 'not provided';
  const facility = input.facility?.trim() ? input.facility.trim() : 'not provided';

  // Distribution for un-coded pumps (error_code === 'NONE') in Model 8100
  const uncodedRepairs = repairs.filter((r) => r.device_model === '8100' && r.error_code === 'NONE');
  const totalUncoded = uncodedRepairs.length || 1;
  const uncodedCounts: Record<string, { count: number; failed_component: string }> = {};

  uncodedRepairs.forEach((r) => {
    if (!uncodedCounts[r.root_cause]) {
      uncodedCounts[r.root_cause] = { count: 0, failed_component: r.failed_component };
    }
    uncodedCounts[r.root_cause].count++;
  });

  const ruleInRuleOutMap: Record<string, string> = {
    'Physical damage - bezel / door':
      'Inspect front bezel corners, door hinges, and latch receiver for cracks, chipping, or play.',
    'Pumping mechanism wear':
      'Run gravimetric delivery rate test with calibrated balance; verify mechanism fingers cycle smoothly without stalling.',
    'Keypad wear':
      'Press all keypad buttons during power-on self-test to verify tactile response, button registration, and audible beep.',
    'No fault found - set / use related':
      'Inspect administration set installation; verify proper set loading and Flo-Stop engagement with a new dedicated set.',
    'Module latch binding':
      'Actuate module release latch; confirm smooth spring return and positive mechanical lock onto PC Unit rail.',
    'Display failure':
      'Attach to PC Unit and power on; inspect LED display for missing segments, dimming, or unreadable digits.',
  };

  const historicalProbabilities: RootCauseRanking[] = Object.entries(uncodedCounts)
    .sort((a, b) => b[1].count - a[1].count)
    .map(([cause, info], idx) => ({
      rank: idx + 1,
      root_cause: cause,
      failed_component: info.failed_component,
      count: info.count,
      likelihood_percent: Math.round((info.count / totalUncoded) * 100),
      adjusted: false,
    }));

  const clinicalQuestions = [
    'Which channel (A, B, C, or D) was the module assigned to when the issue occurred?',
    'Did the issue occur immediately upon attaching/powering on, or during an active drug infusion?',
    'Was any fluid spill, medication residue, or physical drop observed prior to removing the pump?',
  ];

  const intakeChecklist = [
    {
      step: 1,
      title: 'Visual Inspection (Bezel, Door, Latch, IUI Connectors, Fluid Residue)',
      timeEstimate: '2 min',
      instruction:
        'Inspect the front bezel, door assembly, and module latch for cracks, fractures, or latch receiver wear. Inspect both left and right IUI connectors for bent or corroded pins. Check casing and pumping channel for dried fluid residue.',
      checkType: 'Physical Inspection',
    },
    {
      step: 2,
      title: 'Attach to PC Unit & Channel Status Verification',
      timeEstimate: '2 min',
      instruction:
        'Attach the module to an Alaris 8015 PC Unit and power on. Observe the channel indicator LED and note any prompt messages, communication errors, or channel enumeration failure.',
      checkType: 'Interface & Power-On',
    },
    {
      step: 3,
      title: 'Event Log Review',
      timeEstimate: '2 min',
      instruction:
        'Access the module diagnostic maintenance menu on the PC Unit. Review stored event log history to identify any timestamped alarms or fault codes leading to the pump being pulled from the floor.',
      checkType: 'Event Log Interrogation',
    },
    {
      step: 4,
      title: 'Reproduce with a New Dedicated Set',
      timeEstimate: '2 min',
      instruction:
        'Load a new dedicated administration set into the module. Close and latch the door securely; verify the Flo-Stop mechanism prevents free flow and the tubing seats properly against sensors.',
      checkType: 'Set Loading & Flo-Stop',
    },
    {
      step: 5,
      title: 'Quick Functional Checks',
      timeEstimate: '2 min',
      instruction:
        'Verify tactile response of all keypad buttons, confirm channel enumeration (A/B/C/D), and initiate a brief test infusion at 125 mL/hr to verify smooth delivery without nuisance alarms.',
      checkType: 'Functional Verification',
    },
  ];

  const commonCausesWhenNone = historicalProbabilities.map((h) => ({
    root_cause: h.root_cause,
    count: h.count,
    percent: h.likelihood_percent,
    quickCheck: ruleInRuleOutMap[h.root_cause] || 'Bench functional verification with a new dedicated set on a PC Unit.',
  }));

  const banner = 'Not enough information to diagnose — complete intake first.';
  const caseRestatement = `Asset: ${assetId} · Model: Alaris Pump Module (${model}) · Firmware: ${firmware} · Error Code: NONE · Symptom: "${input.reportedProblem || 'Not provided'}"`;

  return {
    isTriageMode: true,
    banner,
    caseRestatement,
    model,
    assetId,
    firmware,
    facility,
    errorCode: 'NONE',
    reportedProblem: input.reportedProblem || 'Not provided',
    intakeChecklist,
    commonCausesWhenNone,
    clinicalQuestions,
    nextStepInstruction:
      'Re-run Fault Finder with the event code (EV-101…EV-140) or specific symptom once the 10-minute intake checklist is complete.',
  };
}

export function isWithin12Months(dateStr: string, refDate: Date = new Date()): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const twelveMonthsAgo = new Date(refDate);
  twelveMonthsAgo.setFullYear(twelveMonthsAgo.getFullYear() - 1);
  return d >= twelveMonthsAgo && d <= refDate;
}

export function generateAssetAdjustedRankings(
  assetId: string,
  model: DeviceModel,
  subsystem: SubsystemType,
  count12m: number,
  lifetimeCount: number,
  assetWorkOrders: WorkOrder[]
): RootCauseRanking[] {
  // Sort work orders chronologically
  const sortedWOs = [...assetWorkOrders].sort(
    (a, b) => new Date(a.date_reported).getTime() - new Date(b.date_reported).getTime()
  );

  if (subsystem === 'Pressure / Occlusion') {
    return [
      {
        rank: 1,
        root_cause: 'Chassis frame deflection / recurring platen compression fatigue',
        failed_component: 'Chassis / Bezel Assembly (Escalation)',
        count: count12m,
        likelihood_percent: 65,
        adjusted: true,
        adjustment_rationale: `Elevated from ${count12m} repeat Pressure/Occlusion repairs in 12 months (${lifetimeCount} lifetime: ${sortedWOs.map(w => w.work_order_id).join(', ')}). Multiple pressure sensor calibrations and bezel repairs on the same module indicate structural frame fatigue rather than an isolated component drift.`,
      },
      {
        rank: 2,
        root_cause: 'Patient-side pressure sensor drift',
        failed_component: 'Pressure sensor (patient-side)',
        count: count12m,
        likelihood_percent: 25,
        adjusted: true,
        adjustment_rationale: 'Demoted: recalibrating the sensor on this asset has repeatedly failed to hold specification.',
      },
      {
        rank: 3,
        root_cause: 'Physical damage - bezel / door',
        failed_component: 'Bezel / door assembly',
        count: sortedWOs.filter((w) => w.failed_component.toLowerCase().includes('bezel')).length,
        likelihood_percent: 10,
        adjusted: true,
        adjustment_rationale: 'Prior bezel replacement documented in asset repair history.',
      },
    ];
  }

  // Generic fallback for other subsystems
  return [
    {
      rank: 1,
      root_cause: `Repeated ${subsystem} subsystem failure (escalation)`,
      failed_component: 'Module Subsystem',
      count: count12m,
      likelihood_percent: 70,
      adjusted: true,
      adjustment_rationale: `Escalation triggered by ${count12m} repairs in 12 months on ${subsystem}.`,
    },
    {
      rank: 2,
      root_cause: 'Component failure (demoted)',
      failed_component: 'Isolated Component',
      count: 1,
      likelihood_percent: 30,
      adjusted: true,
      adjustment_rationale: 'Demoted: individual component replacement has failed to provide a lasting fix.',
    },
  ];
}

export function buildFaultTreeSequence(
  model: DeviceModel,
  errorCode: string
): { diagnosticSteps: TestStep[]; postRepairTests: string[] } {
  const steps: TestStep[] = [];
  let postRepairTests: string[] = [];
  const code = (errorCode || '').toUpperCase().trim();

  if (code === 'EV-101' || code === 'EV-112') {
    // Troubleshooting Guide Section 4.1: Check IV set / patient-side occlusion
    steps.push({
      step_number: 1,
      type: 'reproduce',
      title: 'Reproduce with New Dedicated Set',
      instruction:
        'Load a new dedicated Alaris administration set with all clamps open and run at nominal rate. If no alarm occurs, problem is likely use-related (closed stopcock, kinked tubing, non-dedicated set). Document "no fault found - set / use related".',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 2,
      type: 'inspect',
      title: 'Inspect Door, Bezel & Latch Assembly',
      instruction:
        'Inspect the front bezel, door assembly, and module latch. Verify physical integrity, hinge alignment, and positive latch engagement. Damage or hairline cracking prevents the administration set from properly seating against the pressure transducers (SYN-P-1001, SYN-P-1002).',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 3,
      type: 'check_zero',
      title: 'Patient-Side Occlusion Pressure Verification',
      instruction:
        'Run patient-side occlusion pressure verification with calibrated digital gauge (nominal limit: 9.0 ± 1.5 psi). If within limits, no hardware fault exists. If out of limits, perform pressure calibration and re-verify.',
      threshold_spec: 'Patient-side occlusion limit: 9.0 ± 1.5 psi',
      cost_tier: 'calibration',
      invasive_tier: 'minimal',
    });
    steps.push({
      step_number: 4,
      type: 'replace',
      title: 'Evaluate Sensor Drift vs Replacement (Misdiagnosis Trap)',
      instruction:
        'If still out of limits after calibration, or if asset repair history documents a prior calibration within recent months, REPLACE the patient-side pressure sensor (SYN-P-1030) rather than recalibrating again.',
      threshold_spec: 'Recalibrating a drifting sensor that fails again weeks later is a known trap',
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    postRepairTests = [
      'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)',
      'Fluid-side occlusion test',
      'Rate accuracy verification (gravimetric 10.0 g ± 5%)',
      'Electrical safety test',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'EV-118') {
    // Troubleshooting Guide Section 4.2: Fluid-side occlusion alarm
    steps.push({
      step_number: 1,
      type: 'reproduce',
      title: 'Check Fluid Path & Container Clamps',
      instruction:
        'Check for closed roller clamp, empty IV fluid container, or kinked line above the module (use error).',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 2,
      type: 'check_zero',
      title: 'Fluid-Side Occlusion Test Protocol',
      instruction:
        'Run the fluid-side occlusion test per procedure. Clamp fluid-side line and verify alarm triggers. Fails → perform pressure calibration.',
      threshold_spec: 'Alarm when the fluid-side line is clamped',
      cost_tier: 'calibration',
      invasive_tier: 'minimal',
    });
    steps.push({
      step_number: 3,
      type: 'replace',
      title: 'Replace Fluid-Side Pressure Sensor',
      instruction:
        'If fluid-side occlusion test still fails after pressure calibration, replace fluid-side pressure sensor (SYN-P-1031).',
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    postRepairTests = [
      'Fluid-side occlusion test',
      'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)',
      'Rate accuracy verification (gravimetric)',
      'Electrical safety test',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'EV-124') {
    // Troubleshooting Guide Section 4.5: Air-in-line alarms
    steps.push({
      step_number: 1,
      type: 'clean',
      title: 'Clean Air-In-Line Sensor Channel First',
      instruction:
        'Clean the air-in-line sensor channel thoroughly with approved hospital cleaner and lint-free swab. Dried medication residue is the primary cause of false AIL alarms. Retest with primed set.',
      threshold_spec: 'Sensor channel clean of fluid residue',
      cost_tier: 'free',
      invasive_tier: 'minimal',
    });
    steps.push({
      step_number: 2,
      type: 'replace',
      title: 'Replace Air-In-Line Sensor Assembly',
      instruction:
        'If false air-in-line alarms persist with clean primed administration tubing, replace air-in-line sensor assembly (SYN-P-1020).',
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    postRepairTests = [
      'Air-in-line sensor test (alarm on air, silent on primed set)',
      'Rate accuracy verification (gravimetric)',
      'Electrical safety test',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'EV-131') {
    // Troubleshooting Guide Section 4.4: Door open alarm with door closed
    steps.push({
      step_number: 1,
      type: 'inspect',
      title: 'Inspect Bezel, Door & Hinge Alignment',
      instruction:
        'Inspect the front bezel, door, and hinge pin. If cracked or broken, replace ASSY BEZEL (SYN-P-1001) or DOOR ASSY (SYN-P-1002).',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 2,
      type: 'replace',
      title: 'Replace Door Ajar / Flo-Stop Sensor',
      instruction:
        'If door and bezel are physically intact but EV-131 alarm persists, replace door ajar / Flo-Stop sensor assembly (SYN-P-1010).',
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    postRepairTests = [
      'Door ajar / Flo-Stop sensor test',
      'Patient-side occlusion pressure verification',
      'Electrical safety test',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'EV-140') {
    // Troubleshooting Guide Section 4.6: Channel communication / IUI
    steps.push({
      step_number: 1,
      type: 'inspect',
      title: 'Inspect Left & Right IUI Connectors',
      instruction:
        'Inspect both IUI connectors for corrosion, bent/recessed pins, or fluid residue. Clean contacts if lightly soiled.',
      threshold_spec: 'Zero corrosion or pin damage',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 2,
      type: 'replace',
      title: 'Replace IUI Connector Kit',
      instruction:
        'If corrosion or bent pins are present on either IUI connector, replace the IUI connector kit (SYN-P-1050).',
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    steps.push({
      step_number: 3,
      type: 'inspect',
      title: 'Check Module Firmware Version',
      instruction:
        'Check module firmware release. Firmware 9.12.1-sim accounts for 16 of 30 fleet-wide EV-140 channel errors. Evaluate firmware upgrade per engineering bulletin.',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    postRepairTests = [
      'Channel ID / IUI connector test with PC Unit (8015)',
      'Functional checks',
      'Electrical safety test',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  // Default flow rate / mechanical sequence
  steps.push({
    step_number: 1,
    type: 'inspect',
    title: 'Visual & Mechanical Inspection',
    instruction:
      'Perform complete external inspection of bezel, door latch, keypad, and IUI connectors. Confirm dedicated set was loaded correctly.',
    cost_tier: 'free',
    invasive_tier: 'non-invasive',
  });
  steps.push({
    step_number: 2,
    type: 'reproduce',
    title: 'Functional Checks & Diagnostic Interrogation',
    instruction:
      'Attach module to PC Unit and interrogate maintenance log for stored fault codes.',
    cost_tier: 'free',
    invasive_tier: 'minimal',
  });
  steps.push({
    step_number: 3,
    type: 'check_zero',
    title: 'Rate Accuracy Verification (Gravimetric)',
    instruction:
      'Run gravimetric flow rate verification (10.0 g ± 5%). If out of limits, execute rate calibration. If still failing, replace pumping mechanism (SYN-P-1040).',
    threshold_spec: 'Rate accuracy: 10.0 g ± 5%',
    cost_tier: 'calibration',
    invasive_tier: 'minimal',
  });
  postRepairTests = [
    'Rate accuracy verification (gravimetric 10.0 g ± 5%)',
    'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)',
    'Electrical safety test',
  ];
  return { diagnosticSteps: steps, postRepairTests };
}

export function runDiagnosis(input: DiagnosticCaseInput): DiagnosticReport | TriageReport {
  let assetId = input.assetId?.trim() ? input.assetId.trim() : 'not provided';
  const model: DeviceModel = '8100';
  let firmware = input.firmware?.trim() ? input.firmware.trim() : 'not provided';
  let facility = input.facility?.trim() ? input.facility.trim() : 'not provided';
  const errorCode = input.errorCode?.trim() ? input.errorCode.trim() : 'not provided';
  const reportedProblem = input.reportedProblem?.trim() ? input.reportedProblem.trim() : 'not provided';

  // Auto-fill firmware and facility from asset registry when Asset ID is provided
  if (assetId !== 'not provided') {
    const asset = getAssetById(assetId);
    if (asset) {
      if (!firmware || firmware === 'not provided') {
        firmware = asset.firmware_version;
      }
      if (!facility || facility === 'not provided') {
        facility = asset.facility;
      }
    }
  }

  // Check if vague input requires triage mode
  if (isVagueInput(reportedProblem, errorCode)) {
    return runTriage({ ...input, model, assetId, firmware, facility });
  }

  // Check intake conflict
  const intakeCheck = checkIntakeConflict(errorCode, reportedProblem, model);

  // 1. Case Restatement in one line
  const caseRestatement = `Model: ${model} | Firmware: ${firmware} | Error Code: ${errorCode} | Reported Problem: ${reportedProblem} | Asset ID: ${assetId}`;

  // 2. Rank most likely root causes using frequency evidence from repair history
  let candidateRepairs = repairs.filter((r) => r.device_model === model);
  if (errorCode !== 'not provided') {
    const codeRepairs = candidateRepairs.filter((r) => r.error_code === errorCode);
    if (codeRepairs.length > 0) {
      candidateRepairs = codeRepairs;
    }
  }

  // Group by root_cause
  const causeGroups: Record<string, { count: number; failed_component: string }> = {};
  candidateRepairs.forEach((r) => {
    if (!causeGroups[r.root_cause]) {
      causeGroups[r.root_cause] = {
        count: 0,
        failed_component: r.failed_component,
      };
    }
    causeGroups[r.root_cause].count++;
  });

  const totalMatching = candidateRepairs.length || 1;
  let rawRankings: RootCauseRanking[] = Object.entries(causeGroups)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 4)
    .map(([cause, info], idx) => ({
      rank: idx + 1,
      root_cause: cause,
      failed_component: info.failed_component,
      count: info.count,
      likelihood_percent: Math.round((info.count / totalMatching) * 100),
      adjusted: false,
    }));

  // Smart adjustment based on specific reported problem wording
  const probLower = reportedProblem.toLowerCase();
  const techNotesLower = (input.technicianNotes || '').toLowerCase();
  const combinedNotes = `${probLower} ${techNotesLower}`;

  let adjustmentRationale: string | undefined = undefined;
  let targetBoostCause: string | undefined = undefined;

  if (combinedNotes.includes('bezel') || combinedNotes.includes('cracked') || combinedNotes.includes('door damaged')) {
    targetBoostCause = 'Physical damage - bezel / door';
    adjustmentRationale = 'Adjusted bezel/door damage to top ranking due to explicit physical fracture reported.';
  } else if (combinedNotes.includes('latch') || combinedNotes.includes('won\'t latch') || combinedNotes.includes('binding')) {
    targetBoostCause = 'Module latch binding';
    adjustmentRationale = 'Adjusted module latch binding to top ranking because intake notes report PC Unit latching failure.';
  } else if (combinedNotes.includes('keypad') || combinedNotes.includes('key stuck') || combinedNotes.includes('unresponsive key')) {
    targetBoostCause = 'Keypad wear';
    adjustmentRationale = 'Adjusted keypad wear to top ranking because intake reports unresponsive key membranes.';
  } else if (combinedNotes.includes('display') || combinedNotes.includes('segment missing')) {
    targetBoostCause = 'Display failure';
    adjustmentRationale = 'Adjusted display failure to top ranking because intake reports missing LCD segments.';
  } else if (combinedNotes.includes('rate') || combinedNotes.includes('over infusion') || combinedNotes.includes('under infusion')) {
    targetBoostCause = 'Pumping mechanism wear';
    adjustmentRationale = 'Adjusted pumping mechanism wear to top ranking due to flow rate delivery inaccuracy.';
  } else if (combinedNotes.includes('corrosion') || combinedNotes.includes('iui') || combinedNotes.includes('channel error')) {
    targetBoostCause = 'IUI connector corrosion';
    adjustmentRationale = 'Adjusted IUI connector corrosion to top ranking due to channel communication drop off.';
  }

  if (targetBoostCause) {
    const existingIdx = rawRankings.findIndex((r) =>
      r.root_cause.toLowerCase().includes(targetBoostCause!.toLowerCase())
    );
    if (existingIdx > 0) {
      const [item] = rawRankings.splice(existingIdx, 1);
      item.adjusted = true;
      item.adjustment_rationale = adjustmentRationale;
      rawRankings.unshift(item);
    } else if (existingIdx === -1) {
      const countInFleet = repairs.filter((r) =>
        r.device_model === model && r.root_cause.toLowerCase().includes(targetBoostCause!.toLowerCase())
      ).length;
      rawRankings.unshift({
        rank: 1,
        root_cause: targetBoostCause,
        failed_component: targetBoostCause.includes('Bezel') ? 'Bezel / door assembly' : 'Component',
        count: countInFleet,
        likelihood_percent: Math.round((countInFleet / totalMatching) * 100) || 50,
        adjusted: true,
        adjustment_rationale: adjustmentRationale,
      });
      if (rawRankings.length > 4) rawRankings.pop();
    }
  }

  rawRankings = rawRankings.map((r, i) => ({ ...r, rank: i + 1 }));

  // 3. Check Asset History for ESCALATION Alert (≥3 repairs in 12 months on same subsystem)
  const assetWorkOrders = repairs.filter((r) => r.asset_id.toUpperCase() === assetId.toUpperCase());
  let escalation: EscalationAlert = {
    triggered: false,
    asset_id: assetId,
    subsystem: 'Pressure / Occlusion',
    repair_count_12m: 0,
    lifetime_repair_count: 0,
    badge_text: '',
    repairs: [],
    rationale: '',
    recommended_action: '',
  };

  let assetAdjustedRankings: RootCauseRanking[] | undefined = undefined;

  if (assetId !== 'not provided' && assetWorkOrders.length > 0) {
    const subsystem12m: Record<SubsystemType, WorkOrder[]> = {
      'Pressure / Occlusion': [],
      'Flow / Delivery': [],
      'Syringe Detection': [],
      'Door / Mechanical': [],
      Keypad: [],
      'Housing / Structure': [],
      Connectivity: [],
      Power: [],
      'Use Error / None': [],
    };

    const subsystemLifetime: Record<SubsystemType, WorkOrder[]> = {
      'Pressure / Occlusion': [],
      'Flow / Delivery': [],
      'Syringe Detection': [],
      'Door / Mechanical': [],
      Keypad: [],
      'Housing / Structure': [],
      Connectivity: [],
      Power: [],
      'Use Error / None': [],
    };

    // Calculate reference date based on latest repair in fleet (2026-11-02 simulated time)
    const refDate = new Date('2026-11-02');

    assetWorkOrders.forEach((wo) => {
      const sub = mapComponentToSubsystem(wo.failed_component);
      subsystemLifetime[sub].push(wo);
      if (isWithin12Months(wo.date_reported, refDate)) {
        subsystem12m[sub].push(wo);
      }
    });

    for (const [subName, woList12m] of Object.entries(subsystem12m)) {
      if (subName === 'Use Error / None') continue;
      if (woList12m.length >= 3) {
        const sub = subName as SubsystemType;
        const count12m = woList12m.length;
        const countLifetime = subsystemLifetime[sub].length;
        const badge = `${count12m} in last 12 months (${countLifetime} lifetime)`;

        escalation = {
          triggered: true,
          asset_id: assetId,
          subsystem: sub,
          repair_count_12m: count12m,
          lifetime_repair_count: countLifetime,
          badge_text: badge,
          repairs: [...subsystemLifetime[sub]].sort(
            (a, b) => new Date(b.date_reported).getTime() - new Date(a.date_reported).getTime()
          ),
          rationale: `Asset ${assetId} has ${count12m} repairs on the ${sub} subsystem in the last 12 months (${countLifetime} lifetime repairs). Repetitive failures on the same functional subsystem indicate a systemic shared root cause—such as chassis frame deflection or repeated platen fatigue—rather than an isolated component drift.`,
          recommended_action: `ESCALATION MANDATE: Remove pump module from service and tag immediately. Do not perform routine recalibration or part replacement. Initiate root-cause review with Biomedical Engineering leadership or submit for factory overhaul.`,
        };

        assetAdjustedRankings = generateAssetAdjustedRankings(
          assetId,
          model,
          sub,
          count12m,
          countLifetime,
          assetWorkOrders
        );
        break;
      }
    }
  }

  // 4. Firmware-adjusted ranking layer
  let firmwareAdjusted: FirmwareAdjustedRankingInfo | undefined = undefined;
  const firmwareAdvisories: string[] = [];

  if (firmware === '9.12.1-sim') {
    firmwareAdvisories.push(
      'FIRMWARE 9.12.1-sim ADVISORY: Fleet records indicate 16 of 30 (53%) EV-140 channel communication faults occurred on firmware 9.12.1-sim. Verify IUI connector pin integrity (SYN-P-1050) and review firmware upgrade bulletin.'
    );
  }

  // 5. Build Fault Tree Sequence & Action Plan
  const { diagnosticSteps } = buildFaultTreeSequence(model, errorCode);

  const topCauseRanking =
    escalation.triggered && assetAdjustedRankings && assetAdjustedRankings.length > 0
      ? assetAdjustedRankings[0]
      : rawRankings[0];

  const topCauseName = topCauseRanking?.root_cause || 'Patient-side pressure sensor drift';

  // Determine parts for top cause
  const recommendedParts: PartRecommendation[] = [];
  let nextPartIfFails: PartRecommendation | null = null;
  let potentialSavings: { message: string; savedPartCost: number; savedLeadDays: number } | null = null;

  if (topCauseName === 'Patient-side pressure sensor drift') {
    // Top cause is calibration (no part needed initially)
    nextPartIfFails = getPartForRootCause('Patient-side pressure sensor failure', model);
    if (nextPartIfFails) {
      potentialSavings = {
        message: `Pressure calibration first — avoids $${nextPartIfFails.unit_cost_usd.toFixed(2)} part and ${nextPartIfFails.lead_time_days}-day lead time`,
        savedPartCost: nextPartIfFails.unit_cost_usd,
        savedLeadDays: nextPartIfFails.lead_time_days,
      };
    }
  } else if (topCauseName === 'Air-in-line sensor contamination') {
    nextPartIfFails = getPartForRootCause('Air-in-line sensor', model);
    if (nextPartIfFails) {
      potentialSavings = {
        message: `Channel cleaning first — avoids $${nextPartIfFails.unit_cost_usd.toFixed(2)} part and ${nextPartIfFails.lead_time_days}-day lead time`,
        savedPartCost: nextPartIfFails.unit_cost_usd,
        savedLeadDays: nextPartIfFails.lead_time_days,
      };
    }
  } else if (topCauseName === 'Module latch binding') {
    nextPartIfFails = getPartForRootCause('Module latch', model);
    if (nextPartIfFails) {
      potentialSavings = {
        message: `Latch adjustment & lubrication first — avoids $${nextPartIfFails.unit_cost_usd.toFixed(2)} part and ${nextPartIfFails.lead_time_days}-day lead time`,
        savedPartCost: nextPartIfFails.unit_cost_usd,
        savedLeadDays: nextPartIfFails.lead_time_days,
      };
    }
  } else if (!escalation.triggered) {
    const part = getPartForRootCause(topCauseName, model);
    if (part) {
      recommendedParts.push(part);
    }
  }

  // Cause-specific repair steps
  let repairSteps: string[] = [];
  let calibs: string[] = [];
  let postTests: string[] = [];

  if (escalation.triggered) {
    repairSteps = [
      `DO NOT PROCEED WITH ROUTINE RECALIBRATION OR COMPONENT REPLACEMENT: Escalation triggered (${escalation.badge_text} on ${escalation.subsystem}).`,
      `Tag pump module out of clinical service immediately. Affix red physical lockout tag to handle.`,
      `Package module with complete work order repair history (${escalation.repairs.map((r) => r.work_order_id).join(', ')}) for root-cause review by Biomedical Engineering leadership.`,
      `Evaluate chassis frame for platen deflection or retire module per Clinical Engineering asset life-cycle policy.`,
    ];
    calibs = [];
    postTests = ['Complete Performance Verification Test (PVT) protocol', 'Electrical safety test'];
  } else if (topCauseName === 'Patient-side pressure sensor drift') {
    repairSteps = [
      'Inspect bezel, door, and latch to confirm the administration set seats flush against pressure transducers.',
      'Connect digital pressure gauge and execute patient-side occlusion pressure verification against 9.0 ± 1.5 psi limit.',
      'Enter service calibration mode and perform electronic pressure sensor calibration.',
      'Re-verify occlusion alarm point. If reading fails to hold 9.0 ± 1.5 psi or if module was calibrated recently, replace sensor SYN-P-1030.',
    ];
    calibs = ['Pressure calibration'];
    postTests = [
      'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)',
      'Fluid-side occlusion test',
      'Rate accuracy verification (gravimetric 10.0 g ± 5%)',
      'Electrical safety test',
    ];
  } else if (topCauseName === 'Patient-side pressure sensor failure') {
    repairSteps = [
      'De-energize pump module and disconnect from PC Unit.',
      'Remove front bezel screws and disconnect pressure sensor flex harness from main logic PCB.',
      'Install replacement patient-side pressure sensor assembly (SYN-P-1030).',
      'Execute pressure calibration in service menu, then verify occlusion pressure (9.0 ± 1.5 psi).',
    ];
    calibs = ['Pressure calibration'];
    postTests = [
      'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)',
      'Fluid-side occlusion test',
      'Rate accuracy verification (gravimetric)',
      'Electrical safety test',
    ];
  } else if (topCauseName === 'Fluid-side pressure sensor drift') {
    repairSteps = [
      'Confirm upstream fluid line is unkinked and roller clamp is fully open.',
      'Execute fluid-side occlusion test in service mode.',
      'Perform pressure calibration. If test fails after calibration, replace fluid-side sensor SYN-P-1031.',
    ];
    calibs = ['Pressure calibration'];
    postTests = [
      'Fluid-side occlusion test',
      'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)',
      'Electrical safety test',
    ];
  } else if (topCauseName === 'Physical damage - bezel / door') {
    repairSteps = [
      'Remove hinge pins and dismount damaged front bezel / door assembly.',
      'Install replacement ASSY BEZEL (SYN-P-1001) or DOOR ASSY (SYN-P-1002).',
      'Verify door captures platen smoothly and holds tight seal against pressure transducers.',
      'Execute patient-side occlusion pressure verification and functional door tests.',
    ];
    calibs = [];
    postTests = [
      'Door ajar / Flo-Stop sensor test',
      'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)',
      'Electrical safety test',
    ];
  } else if (topCauseName === 'IUI connector corrosion') {
    repairSteps = [
      'Dismount module housing and inspect left/right IUI connector flex cables.',
      'Disconnect corroded connector assembly and install new IUI CONNECTOR KIT (SYN-P-1050).',
      'Inspect module firmware release. If on 9.12.1-sim, evaluate firmware update.',
      'Connect to Alaris 8015 PC Unit and verify immediate channel bus communication.',
    ];
    calibs = [];
    postTests = [
      'Channel ID / IUI connector test with PC Unit (8015)',
      'Functional checks',
      'Electrical safety test',
    ];
  } else if (topCauseName === 'Air-in-line sensor contamination') {
    repairSteps = [
      'Clean ultrasonic sensor slot with lint-free foam swab moistened with 70% isopropyl alcohol.',
      'Ensure all dried fluid crystallization is removed from transducer face.',
      'Retest with primed administration set. If false alarms persist, replace AIL sensor (SYN-P-1020).',
    ];
    calibs = [];
    postTests = [
      'Air-in-line sensor test (alarm on air, silent on primed set)',
      'Rate accuracy verification (gravimetric)',
      'Electrical safety test',
    ];
  } else if (topCauseName === 'Door sensor wear') {
    repairSteps = [
      'Remove bezel and inspect door sensor switch actuation.',
      'Install replacement DOOR SENSOR ASSY (SYN-P-1010).',
      'Verify door-open alarm triggers reliably when door unlatches.',
    ];
    calibs = [];
    postTests = ['Door ajar / Flo-Stop sensor test', 'Electrical safety test'];
  } else if (topCauseName === 'Pumping mechanism wear') {
    repairSteps = [
      'Inspect peristaltic fingers and platen for grooving or mechanical wear.',
      'If error is moderate, perform gravimetric rate calibration.',
      'If wear is visible or error persists, replace PUMPING MECHANISM ASSY (SYN-P-1040).',
    ];
    calibs = ['Rate calibration'];
    postTests = [
      'Rate accuracy verification (gravimetric 10.0 g ± 5%)',
      'Patient-side occlusion pressure verification',
      'Electrical safety test',
    ];
  } else if (topCauseName === 'Keypad wear') {
    repairSteps = [
      'Peel worn keypad membrane and clean surface residue.',
      'Align and adhere replacement KEYPAD OVERLAY (SYN-P-1060).',
      'Verify all key actuations register with audio-visual response.',
    ];
    calibs = [];
    postTests = ['Keypad function test', 'Electrical safety test'];
  } else {
    repairSteps = [
      'Perform complete diagnostic evaluation per Section 4 troubleshooting guide.',
      'Execute component functional verification and calibration.',
    ];
    calibs = [];
    postTests = ['Functional checks', 'Electrical safety test'];
  }

  // 6. Misdiagnosis Traps with real come-back counts
  const misdiagnosisTraps: MisdiagnosisTrap[] = [];

  // Trap 1: Pressure sensor calibration drift (14 of 45 cases did not hold)
  if (
    errorCode === 'EV-101' ||
    errorCode === 'EV-112' ||
    reportedProblem.toLowerCase().includes('occlusion')
  ) {
    misdiagnosisTraps.push({
      trap_name: 'Calibration Did Not Hold: Recalibrating Drifting Pressure Sensor Instead of Replacing',
      description:
        'Recalibrating a patient-side pressure sensor that is drifting provides only temporary relief. The sensor inevitably drifts back out of specification within weeks, triggering recurring nuisance occlusion alarms.',
      prevention_rule:
        'Check module history for prior calibrations. If calibrated within recent months or failing to hold 9.0 ± 1.5 psi, REPLACE sensor (SYN-P-1030) rather than recalibrating.',
      failed_action_summary:
        'Pressure calibration did not hold in 14 of 45 cases (14 → patient-side pressure sensor replacement SYN-P-1030)',
      supporting_work_orders: [
        { prior_wo: 'WO-27016', follow_up_wo: 'WO-27026', asset_id: 'PM-1035' },
        { prior_wo: 'WO-27010', follow_up_wo: 'WO-27029', asset_id: 'PM-1082' },
        { prior_wo: 'WO-27019', follow_up_wo: 'WO-27027', asset_id: 'PM-1097' },
        { prior_wo: 'WO-27022', follow_up_wo: 'WO-27030', asset_id: 'PM-1006' },
      ],
    });

    misdiagnosisTraps.push({
      trap_name: 'Bezel Fracture or Latch Wear Masking Intermittent Occlusion Alarms',
      description:
        'A cracked front bezel or worn door latch keeps the administration set from seating firmly against the pressure transducers, triggering false occlusion alarms.',
      prevention_rule:
        'Always inspect bezel (SYN-P-1001) and door (SYN-P-1002) integrity before recalibrating pressure transducers.',
      failed_action_summary:
        'Door/bezel damage accounts for 30 historical repairs; cracked housing prevents proper tubing compression.',
      supporting_work_orders: [
        { prior_wo: 'WO-27009', follow_up_wo: 'WO-27039', asset_id: 'PM-1050' },
        { prior_wo: 'WO-27079', follow_up_wo: 'WO-27143', asset_id: 'PM-1160' },
      ],
    });
  }

  // Trap 2: Air-in-line sensor contamination
  if (errorCode === 'EV-124' || reportedProblem.toLowerCase().includes('air')) {
    misdiagnosisTraps.push({
      trap_name: 'Replacing Air-In-Line Sensor When Channel Is Contaminated',
      description:
        'Technicians often assume false air-in-line alarms require hardware replacement, overlooking dried fluid or medication crystallization on the ultrasonic crystal face.',
      prevention_rule:
        'Thoroughly clean sensor channel with approved alcohol wipe first. All 9 historical EV-124 work orders were resolved by cleaning without part replacement.',
      failed_action_summary:
        'Cleaning resolved 9 of 9 EV-124 cases without hardware replacement (avoids $88.00 part SYN-P-1020).',
      supporting_work_orders: [
        { prior_wo: 'WO-27011', follow_up_wo: 'WO-27011', asset_id: 'PM-1081' },
        { prior_wo: 'WO-27023', follow_up_wo: 'WO-27023', asset_id: 'PM-1085' },
      ],
    });
  }

  // Trap 3: IUI connector corrosion & firmware sensitivity
  if (errorCode === 'EV-140' || reportedProblem.toLowerCase().includes('channel') || reportedProblem.toLowerCase().includes('recognize')) {
    misdiagnosisTraps.push({
      trap_name: 'IUI Connector Corrosion & Firmware 9.12.1-sim Channel Disconnects',
      description:
        'Modules on firmware 9.12.1-sim show 16 of 30 fleet-wide EV-140 channel communication errors. Cleaning lightly oxidized pins without addressing severe corrosion leads to repeat failure under clinical vibration.',
      prevention_rule:
        'Inspect pins under magnification. If green copper corrosion or pitted gold plating is observed, replace IUI connector kit SYN-P-1050 and check firmware bulletin.',
      failed_action_summary:
        '16 of 30 EV-140 channel communication errors occurred on firmware 9.12.1-sim.',
      supporting_work_orders: [
        { prior_wo: 'WO-27004', follow_up_wo: 'WO-27032', asset_id: 'PM-1073' },
        { prior_wo: 'WO-27012', follow_up_wo: 'WO-27033', asset_id: 'PM-1114' },
      ],
    });
  }

  const matchingFaultTree = getMatchingFaultTree(errorCode, topCauseName);

  return {
    isTriageMode: false,
    model,
    assetId,
    firmware,
    facility,
    errorCode,
    reportedProblem,
    caseRestatement,
    rankings: rawRankings,
    assetAdjustedRankings,
    firmwareAdjusted,
    firmwareAdvisories,
    diagnosticSteps,
    topCauseActionPlan: {
      root_cause: topCauseName,
      isEscalationPlan: escalation.triggered,
      repair_steps: repairSteps,
      parts: recommendedParts,
      nextPartIfFails: nextPartIfFails || undefined,
      required_calibrations: calibs,
      post_repair_tests: postTests,
    },
    potentialSavings: potentialSavings || undefined,
    misdiagnosisTraps,
    escalation,
    safetyRules: GENERAL_SAFETY_RULES,
    matchingFaultTree,
    intakeConflict: intakeCheck,
  };
}

export function getPartForRootCause(cause: string, model: DeviceModel = '8100'): PartRecommendation | null {
  const c = (cause || '').toLowerCase();

  if (c.includes('patient-side') || c.includes('downstream')) {
    const p = getPartByNumber('SYN-P-1030');
    return p ? { ...p, qty: 1 } : null;
  }
  if (c.includes('fluid-side') || c.includes('upstream')) {
    const p = getPartByNumber('SYN-P-1031');
    return p ? { ...p, qty: 1 } : null;
  }
  if (c.includes('bezel') || c.includes('door damaged')) {
    const p = getPartByNumber('SYN-P-1001');
    return p ? { ...p, qty: 1 } : null;
  }
  if (c.includes('door sensor') || c.includes('door ajar') || c.includes('flo-stop')) {
    const p = getPartByNumber('SYN-P-1010');
    return p ? { ...p, qty: 1 } : null;
  }
  if (c.includes('air-in-line') || c.includes('ail')) {
    const p = getPartByNumber('SYN-P-1020');
    return p ? { ...p, qty: 1 } : null;
  }
  if (c.includes('pumping mechanism') || c.includes('rate accuracy') || c.includes('flow rate')) {
    const p = getPartByNumber('SYN-P-1040');
    return p ? { ...p, qty: 1 } : null;
  }
  if (c.includes('iui') || c.includes('connector') || c.includes('channel')) {
    const p = getPartByNumber('SYN-P-1050');
    return p ? { ...p, qty: 1 } : null;
  }
  if (c.includes('keypad')) {
    const p = getPartByNumber('SYN-P-1060');
    return p ? { ...p, qty: 1 } : null;
  }
  if (c.includes('latch')) {
    const p = getPartByNumber('SYN-P-1070');
    return p ? { ...p, qty: 1 } : null;
  }
  if (c.includes('display')) {
    const p = getPartByNumber('SYN-P-1080');
    return p ? { ...p, qty: 1 } : null;
  }
  return null;
}
