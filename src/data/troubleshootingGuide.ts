import { DeviceModel } from '../types/index.ts';

export interface GuideSpec {
  test: string;
  spec: string;
  lvp_spec?: string;
  syr_spec?: string;
  notes?: string;
}

export const GUIDE_SPECS: GuideSpec[] = [
  {
    test: 'Rate accuracy (gravimetric), Initial / Final Weight (grams)',
    spec: '10.0 g ± 5%',
    lvp_spec: '10.0 g ± 5% [OEM TSM value — synthetic placeholder]',
    notes: '[OEM TSM value — synthetic placeholder]',
  },
  {
    test: 'Patient-side occlusion pressure, Initial / Final Pressure Reading (PSI)',
    spec: '9.0 ± 1.5 psi',
    lvp_spec: '9.0 ± 1.5 psi [OEM TSM value — synthetic placeholder]',
    notes: '[OEM TSM value — synthetic placeholder]',
  },
  {
    test: 'Fluid-side occlusion',
    spec: 'Alarm when the fluid-side line is clamped',
    lvp_spec: 'Alarm when the fluid-side line is clamped [OEM TSM procedure — synthetic placeholder]',
    notes: '[OEM TSM procedure — synthetic placeholder]',
  },
  {
    test: 'Air-in-line sensor',
    spec: 'Alarm when air passes the sensor; no alarm on a primed set',
    lvp_spec: 'Alarm when air passes the sensor; no alarm on a primed set',
  },
  {
    test: 'Door ajar / Flo-Stop sensors',
    spec: 'Door-open alarm when the door opens; set cannot free-flow',
    lvp_spec: 'Door-open alarm when the door opens; set cannot free-flow',
  },
  {
    test: 'Display, alarm, keypad, channel ID / IUI connectors',
    spec: 'Functional pass',
    lvp_spec: 'Functional pass',
  },
  {
    test: 'Electrical safety',
    spec: 'Per facility policy',
    lvp_spec: 'Per facility policy',
  },
];

export const CALIBRATION_RULE =
  'A calibration step is run only after an initial verification fails. If the final verification still fails after calibration, the component is replaced, not recalibrated again.';

export const GENERAL_SAFETY_RULES: string[] = [
  'Tag out any module with a suspected delivery, occlusion, or detection fault until repair and full PVT pass.',
  'Never bypass or disable an alarm to complete a test.',
  'Cheapest, fastest checks first: inspect, clean, reproduce with a new dedicated set, then calibrate, then replace.',
  'After any repair, run the post-repair tests listed for that fault, then the full PVT and electrical safety.',
  'Rule §3.1 (Recurring Subsystem): Check module history. 3 or more repairs on the same subsystem in 12 months → escalate for root-cause review or replacement. Door, bezel, and latch repairs count toward the Pressure / Occlusion subsystem.',
  'Escalate for repeated failure after part replacement, suspected internal fluid ingress, or any malfunction that may have contributed to patient harm (follow facility adverse-event policy; preserve the module and set).',
];

export interface FaultTreeStep {
  order: number;
  action: string;
  decisionCriteria?: string;
  partNeeded?: string;
  calibrationNeeded?: string;
}

export interface FaultTreeSection {
  id: string;
  title: string;
  applicableModels: DeviceModel[];
  symptoms: string[];
  steps: FaultTreeStep[];
  postRepairTests: string[];
}

export const FAULT_TREES: FaultTreeSection[] = [
  {
    id: '4.1',
    title: 'Check IV set / patient-side occlusion alarm (EV-101, EV-112) or failed patient-side occlusion verification',
    applicableModels: ['8100'],
    symptoms: [
      'EV-101 (Check IV set)',
      'EV-112 (Patient-side occlusion)',
      'Check IV set / occlusion alarm with no restriction',
      'Occlusion alarm with no kink',
      'Failed patient-side occlusion pressure accuracy verification',
    ],
    steps: [
      {
        order: 1,
        action: 'Reproduce with a new dedicated administration set with all clamps open. Observe if alarm occurs under free delivery.',
        decisionCriteria: 'No alarm occurs → likely administration set or clinical use related; document "no fault found - set / use related".',
      },
      {
        order: 2,
        action: 'Inspect the door, bezel, and module latch. Verify physical integrity, hinge alignment, and latch engagement.',
        decisionCriteria: 'Damage or cracking keeps set from properly seating against pressure sensors → See 4.4 to replace bezel (SYN-P-1001) or door (SYN-P-1002).',
      },
      {
        order: 3,
        action: 'Run patient-side occlusion pressure accuracy verification using calibrated digital pressure gauge.',
        decisionCriteria: 'Within 9.0 ± 1.5 psi limit → no hardware fault. Out of limits → perform pressure calibration, then verify again.',
      },
      {
        order: 4,
        action: 'If still out of limits after calibration, or if asset history documents a prior calibration within recent months, replace patient-side pressure sensor.',
        decisionCriteria: 'Recalibrating a drifting sensor that fails again weeks later is a known misdiagnosis trap. Check history before recalibrating.',
        partNeeded: 'SYN-P-1030',
        calibrationNeeded: 'Pressure calibration',
      },
    ],
    postRepairTests: [
      'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)',
      'Fluid-side occlusion test',
      'Rate accuracy verification (gravimetric 10.0 g ± 5%)',
      'Electrical safety test',
    ],
  },
  {
    id: '4.2',
    title: 'Fluid-side occlusion alarm with clamps open (EV-118)',
    applicableModels: ['8100'],
    symptoms: [
      'EV-118 (Fluid-side occlusion)',
      'Fluid-side occlusion alarm with clamps open',
      'Upstream occlusion false alarms',
    ],
    steps: [
      {
        order: 1,
        action: 'Check administration set for closed roller clamp, empty IV fluid container, or kinked line above the module (use error).',
        decisionCriteria: 'Kink or closed clamp found → resolve restriction and educate staff.',
      },
      {
        order: 2,
        action: 'Run fluid-side occlusion test per procedure. Verify sensor response when fluid-side line is clamped.',
        decisionCriteria: 'Fails test → perform pressure calibration; if it fails again → replace fluid-side pressure sensor SYN-P-1031.',
        partNeeded: 'SYN-P-1031',
        calibrationNeeded: 'Pressure calibration',
      },
    ],
    postRepairTests: [
      'Fluid-side occlusion test',
      'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)',
      'Rate accuracy verification (gravimetric)',
      'Electrical safety test',
    ],
  },
  {
    id: '4.3',
    title: 'Suspected over/under infusion; failed rate accuracy',
    applicableModels: ['8100'],
    symptoms: [
      'Suspected over/under infusion',
      'Rate accuracy out of tolerance',
      'Gravimetric delivery volume test failure',
    ],
    steps: [
      {
        order: 1,
        action: 'Confirm a dedicated, undamaged administration set was properly loaded and primed.',
        decisionCriteria: 'Set damaged or incorrect type → reload new dedicated set and re-verify.',
      },
      {
        order: 2,
        action: 'Run gravimetric rate verification (target: 10.0 g ± 5%).',
        decisionCriteria: 'Out of limits → perform rate calibration, then verify again.',
        calibrationNeeded: 'Rate calibration',
      },
      {
        order: 3,
        action: 'If still out of limits after calibration, or if visible mechanism wear / finger deformation is observed, replace pumping mechanism.',
        decisionCriteria: 'Persistent flow rate error after rate calibration indicates physical mechanism fatigue.',
        partNeeded: 'SYN-P-1040',
      },
    ],
    postRepairTests: [
      'Rate accuracy verification (gravimetric 10.0 g ± 5%)',
      'Patient-side occlusion pressure verification',
      'Electrical safety test',
    ],
  },
  {
    id: '4.4',
    title: 'Door open alarm with door closed (EV-131); cracked bezel or door',
    applicableModels: ['8100'],
    symptoms: [
      'EV-131 (Door open)',
      'Door open alarm with door closed',
      'Door ajar sensor intermittent',
      'Cracked bezel / door damaged',
      'Body damaged or cracked',
    ],
    steps: [
      {
        order: 1,
        action: 'Inspect the bezel, door assembly, and hinge for cracks, warping, or latch receiver wear.',
        decisionCriteria: 'Cracked or broken bezel or door → replace ASSY BEZEL (SYN-P-1001) or DOOR ASSY (SYN-P-1002).',
        partNeeded: 'SYN-P-1001',
      },
      {
        order: 2,
        action: 'If door and bezel are physically intact but EV-131 alarm persists, test and replace door ajar / Flo-Stop sensor assembly.',
        decisionCriteria: 'Switch contacts or hall sensor defective → replace DOOR SENSOR ASSY (SYN-P-1010).',
        partNeeded: 'SYN-P-1010',
      },
      {
        order: 3,
        action: 'Note: A damaged door often presents first as intermittent occlusion alarms due to incomplete platen compression.',
        decisionCriteria: 'Check set seating and platen alignment under closed door.',
      },
    ],
    postRepairTests: [
      'Door ajar / Flo-Stop sensor test',
      'Patient-side occlusion pressure verification (9.0 ± 1.5 psi)',
      'Electrical safety test',
    ],
  },
  {
    id: '4.5',
    title: 'Air-in-line alarms with no air visible (EV-124)',
    applicableModels: ['8100'],
    symptoms: [
      'EV-124 (Air in line)',
      'Repeated air-in-line alarms, no air visible',
      'AIL sensor false trips',
    ],
    steps: [
      {
        order: 1,
        action: 'Clean the air-in-line ultrasonic sensor channel thoroughly with approved hospital cleaner and lint-free swab (dried medication/fluid residue is the most common cause).',
        decisionCriteria: 'Retest with primed set. If clear → return to service with no part required.',
      },
      {
        order: 2,
        action: 'If still alarming with clean primed tubing, replace air-in-line sensor assembly.',
        decisionCriteria: 'Transducer failure or internal crystal cracking → replace AIL SENSOR ASSY (SYN-P-1020).',
        partNeeded: 'SYN-P-1020',
      },
    ],
    postRepairTests: [
      'Air-in-line sensor test (alarm on air, silent on primed set)',
      'Rate accuracy verification (gravimetric)',
      'Electrical safety test',
    ],
  },
  {
    id: '4.6',
    title: 'Module not recognized by PC Unit / channel error (EV-140)',
    applicableModels: ['8100'],
    symptoms: [
      'EV-140 (Channel communication)',
      'Module not recognized by PC Unit / channel error',
      'IUI connector communication failure',
      'Channel drop off',
    ],
    steps: [
      {
        order: 1,
        action: 'Inspect both left and right IUI connectors for corrosion, bent pins, or fluid residue. Clean contacts if light residue.',
        decisionCriteria: 'Corrosion, green oxidation, or bent pins present → replace IUI connector kit (SYN-P-1050).',
        partNeeded: 'SYN-P-1050',
      },
      {
        order: 2,
        action: 'Check module firmware version. Firmware 9.12.1-sim exhibits an elevated frequency of channel communication errors.',
        decisionCriteria: 'If module is on 9.12.1-sim, review firmware anomaly distribution and upgrade per engineering directive.',
      },
    ],
    postRepairTests: [
      'Channel ID / IUI connector communication test with PC Unit (8015)',
      'Functional checks',
      'Electrical safety test',
    ],
  },
  {
    id: '4.7',
    title: 'Keypad, display, module latch',
    applicableModels: ['8100'],
    symptoms: [
      'Key unresponsive',
      'Display segment missing',
      'Module will not latch to PC Unit',
      'Module latch binding / jammed',
    ],
    steps: [
      {
        order: 1,
        action: 'For unresponsive keys or membrane delamination: replace KEYPAD OVERLAY (SYN-P-1060).',
        decisionCriteria: 'Key press test fails or membrane torn → replace SYN-P-1060.',
        partNeeded: 'SYN-P-1060',
      },
      {
        order: 2,
        action: 'For missing display segments, cracked LCD, or dead pixels: replace DISPLAY ASSY (SYN-P-1080).',
        decisionCriteria: 'Segment display check fails → replace SYN-P-1080.',
        partNeeded: 'SYN-P-1080',
      },
      {
        order: 3,
        action: 'For module failing to latch to PC Unit: inspect release mechanism and replace MODULE LATCH ASSY (SYN-P-1070) if binding or cracked.',
        decisionCriteria: 'Latch fails engagement or release tension → replace SYN-P-1070.',
        partNeeded: 'SYN-P-1070',
      },
    ],
    postRepairTests: [
      'Functional checks (display, alarm, keypad, door, air-in-line, channel ID)',
      'Mechanical latch engagement test',
      'Electrical safety test',
    ],
  },
];

export function getMatchingFaultTree(
  errorCode?: string,
  rootCauseOrSymptom?: string
): FaultTreeSection {
  const code = (errorCode || '').toUpperCase().trim();
  const text = (rootCauseOrSymptom || '').toLowerCase().trim();

  if (code === 'EV-118' || text.includes('fluid-side') || text.includes('upstream')) {
    return FAULT_TREES.find((ft) => ft.id === '4.2') || FAULT_TREES[1];
  }
  if (
    code === 'EV-101' ||
    code === 'EV-112' ||
    text.includes('patient-side') ||
    text.includes('downstream') ||
    text.includes('occlusion')
  ) {
    return FAULT_TREES.find((ft) => ft.id === '4.1') || FAULT_TREES[0];
  }
  if (
    code === 'EV-131' ||
    text.includes('door') ||
    text.includes('bezel') ||
    text.includes('flo-stop')
  ) {
    return FAULT_TREES.find((ft) => ft.id === '4.4') || FAULT_TREES[3];
  }
  if (code === 'EV-124' || text.includes('air-in-line') || text.includes('ail')) {
    return FAULT_TREES.find((ft) => ft.id === '4.5') || FAULT_TREES[4];
  }
  if (
    code === 'EV-140' ||
    text.includes('iui') ||
    text.includes('connector') ||
    text.includes('channel') ||
    text.includes('recognize')
  ) {
    return FAULT_TREES.find((ft) => ft.id === '4.6') || FAULT_TREES[5];
  }
  if (
    text.includes('rate') ||
    text.includes('infusion') ||
    text.includes('gravimetric') ||
    text.includes('flow') ||
    text.includes('pumping')
  ) {
    return FAULT_TREES.find((ft) => ft.id === '4.3') || FAULT_TREES[2];
  }
  if (
    text.includes('keypad') ||
    text.includes('display') ||
    text.includes('latch')
  ) {
    return FAULT_TREES.find((ft) => ft.id === '4.7') || FAULT_TREES[6];
  }

  return FAULT_TREES[0];
}
