export interface GuideSpec {
  test: string;
  lvp_spec: string;
  syr_spec: string;
}

export const GUIDE_SPECS: GuideSpec[] = [
  {
    test: 'Flow rate accuracy (gravimetric)',
    lvp_spec: '±5% at 25 and 125 mL/hr',
    syr_spec: '±2% at 5 and 50 mL/hr',
  },
  {
    test: 'Downstream occlusion alarm threshold',
    lvp_spec: '10 ± 2 psi',
    syr_spec: '10 ± 2 psi',
  },
  {
    test: 'Upstream occlusion detection',
    lvp_spec: 'Alarm within 60 s of closed upstream clamp',
    syr_spec: 'N/A',
  },
  {
    test: 'Pressure sensor zero offset',
    lvp_spec: '±0.5 psi',
    syr_spec: '±0.5 psi (force sensor equivalent)',
  },
  {
    test: 'Battery run time (new battery, 125 mL/hr / 5 mL/hr)',
    lvp_spec: '≥ 240 min at 125 mL/hr',
    syr_spec: '≥ 300 min at 5 mL/hr',
  },
  {
    test: 'Syringe size detection',
    lvp_spec: 'N/A',
    syr_spec: 'Correct size for 3, 5, 10, 20, 30, 60 mL library syringes',
  },
  {
    test: 'Electrical safety',
    lvp_spec: 'Per facility policy',
    syr_spec: 'Per facility policy',
  },
];

export const GENERAL_SAFETY_RULES: string[] = [
  'Remove from service and tag any pump with a suspected delivery, occlusion, or detection fault until repair and performance verification (PV) are complete.',
  'Never bypass, disable, or defeat an alarm or safety feature to complete a test.',
  'Start with the cheapest, fastest checks (visual inspection, cleaning, reproducing the alarm, checking the IV set or syringe) before replacing parts.',
  'After any repair, run the post-repair tests listed for that fault. After any pressure, flow, or detection repair, finish with the full PV and an electrical safety test.',
  'Check asset history. If the same asset has had 3 or more repairs on the same subsystem in 12 months, escalate for root-cause review or replacement instead of repeating the repair.',
  'Escalate to the manufacturer for main board faults, repeated failures after part replacement, or any suspected device malfunction involving patient harm. Follow facility policy for adverse event reporting and preserve device and disposables.',
];

export interface FaultTreeSection {
  id: string;
  title: string;
  applicableModels: ('LVP-X1' | 'SYR-X1')[];
  symptoms: string[];
  steps: {
    order: number;
    action: string;
    decisionCriteria?: string;
    partNeeded?: string;
    calibrationNeeded?: string;
  }[];
  postRepairTests: string[];
}

export const FAULT_TREES: FaultTreeSection[] = [
  {
    id: '4.1',
    title: 'Downstream (patient-side) occlusion alarm (E-102) or failed patient-side occlusion test',
    applicableModels: ['LVP-X1', 'SYR-X1'],
    symptoms: ['E-102', 'Downstream occlusion', 'Patient-side occlusion', 'Nuisance occlusion alarms', 'PM failed - patient side occlusion test'],
    steps: [
      {
        order: 1,
        action: 'Reproduce: load a new dedicated set (or library syringe), open all clamps, and run at 125 mL/hr (or 50 mL/hr). Verify if alarm occurs with no restriction.',
        decisionCriteria: 'If no alarm, inspect use errors (closed stopcock, kinked tubing, non-dedicated set).',
      },
      {
        order: 2,
        action: 'Inspect door and latch (LVP-X1) or driver head clamp (SYR-X1): does door close fully and stay closed under light pressure? A worn latch prevents set compression against pressure sensors.',
        decisionCriteria: 'If latch is loose or opens under light pressure, see Section 4.4.',
      },
      {
        order: 3,
        action: 'Check sensor zero offset: with no pressure applied, verify if reading offset is beyond ±0.5 psi.',
        decisionCriteria: 'If offset > ±0.5 psi or fluid residue on membrane, sensor is drifting.',
      },
      {
        order: 4,
        action: 'Run occlusion pressure test: measure alarm point with calibrated pressure gauge (nominal: 10 ± 2 psi).',
        decisionCriteria: 'Alarm within 10 ± 2 psi: no hardware fault. Out of spec but adjustable: recalibrate pressure sensor. Out of spec after calibration, no alarm by 18 psi, or fluid residue on membrane: replace sensor (LVP-X1: SYN-LV-2101; SYR-X1: SYN-SY-2101) and calibrate.',
        partNeeded: 'SYN-LV-2101 / SYN-SY-2101',
        calibrationNeeded: 'Pressure sensor calibration',
      },
    ],
    postRepairTests: [
      'Downstream occlusion pressure test',
      'Upstream occlusion test (LVP-X1)',
      'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr',
      'Electrical safety test',
    ],
  },
  {
    id: '4.2',
    title: 'Upstream occlusion alarm (E-101), LVP-X1',
    applicableModels: ['LVP-X1'],
    symptoms: ['E-101', 'Upstream occlusion', 'Check upstream', 'Air/upstream alarm'],
    steps: [
      {
        order: 1,
        action: 'Check for closed roller clamp, empty IV bag, or kinked line above pump (use error).',
        decisionCriteria: 'If tubing or clamp restricted, correct setup and educate unit staff.',
      },
      {
        order: 2,
        action: 'With IV set open to atmosphere, read upstream pressure sensor via service diagnostic mode.',
        decisionCriteria: 'If reading is negative or out of self-test range with open set: replace upstream sensor SYN-LV-2102 and calibrate.',
        partNeeded: 'SYN-LV-2102',
        calibrationNeeded: 'Pressure sensor calibration',
      },
    ],
    postRepairTests: [
      'Upstream occlusion test',
      'Downstream occlusion pressure test',
      'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr',
      'Electrical safety test',
    ],
  },
  {
    id: '4.3',
    title: 'Flow rate inaccurate or delivery error (E-201 / E-202)',
    applicableModels: ['LVP-X1', 'SYR-X1'],
    symptoms: ['E-201', 'E-202', 'Flow error', 'Delivery error', 'Rate inaccurate', 'Bag emptied too fast', 'Infusing slow', 'Infusing fast', 'Motor stall', 'Grinding noise'],
    steps: [
      {
        order: 1,
        action: 'Confirm dedicated/compatible IV set (LVP) or library syringe (SYR) was used. Non-compatible consumables are a frequent no-fault-found root cause.',
      },
      {
        order: 2,
        action: 'Run gravimetric flow test at specified test rates (LVP: 25 & 125 mL/hr; SYR: 5 & 50 mL/hr).',
      },
      {
        order: 3,
        action: 'LVP-X1 evaluation: If out of spec with no visible wear, perform flow calibration. If visible finger/platen wear or recalibration does not hold, replace pumping mechanism SYN-LV-3001. If motor stall, grinding noise, erratic encoder counts, or E-202, replace motor/encoder SYN-LV-3010.',
        partNeeded: 'SYN-LV-3001 (Mechanism) or SYN-LV-3010 (Motor)',
        calibrationNeeded: 'Flow rate calibration',
      },
      {
        order: 4,
        action: 'SYR-X1 evaluation: If backlash, dry or worn lead screw, or grinding, replace lead screw and drive nut assembly SYN-SY-3001. If motor stall or E-202, replace drive motor with encoder SYN-SY-3010.',
        partNeeded: 'SYN-SY-3001 (Lead screw) or SYN-SY-3010 (Motor)',
        calibrationNeeded: 'Flow rate calibration',
      },
    ],
    postRepairTests: [
      'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr (or 5 & 50 mL/hr)',
      'Downstream occlusion pressure test',
      'Full performance verification (PV)',
      'Electrical safety test',
    ],
  },
  {
    id: '4.4',
    title: 'Door open alarm (E-301) or door won\'t latch, LVP-X1',
    applicableModels: ['LVP-X1'],
    symptoms: ['E-301', 'Door open', 'Door won\'t latch', 'Door won\'t stay closed', 'Door hanging loose', 'Door broken off', 'Door cracked'],
    steps: [
      {
        order: 1,
        action: 'Inspect latch spring, pawl, and hinge assembly.',
      },
      {
        order: 2,
        action: 'If broken spring, worn pawl, or cracked latch: replace door latch assembly SYN-LV-4001.',
        partNeeded: 'SYN-LV-4001',
      },
      {
        order: 3,
        action: 'If sheared hinge pin: replace with hinge pin kit SYN-LV-4002. If door frame is cracked or broken: replace complete door assembly SYN-LV-4003.',
        partNeeded: 'SYN-LV-4002 or SYN-LV-4003',
      },
      {
        order: 4,
        action: 'Note: A worn latch often manifests first as intermittent occlusion alarms because the IV set is not held compressed against the pressure transducers.',
      },
    ],
    postRepairTests: [
      'Door sensor / latch function test',
      'Downstream occlusion pressure test',
      'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr',
      'Electrical safety test',
    ],
  },
  {
    id: '4.5',
    title: 'Plunger not detected (E-401), SYR-X1',
    applicableModels: ['SYR-X1'],
    symptoms: ['E-401', 'Plunger alarm', 'Plunger not detected', 'Syringe not engaging', 'Won\'t recognize syringe plunger', 'Driver head broken'],
    steps: [
      {
        order: 1,
        action: 'Clean plunger sensor and driver head first. Dried medication residue is the most frequent cause. Retest.',
      },
      {
        order: 2,
        action: 'If still failing, or flange switch is intermittent or stuck closed: replace plunger detection sensor SYN-SY-2201.',
        partNeeded: 'SYN-SY-2201',
      },
      {
        order: 3,
        action: 'If driver head housing is cracked or flange clamp does not close: replace driver head assembly SYN-SY-2202 and calibrate force sensor.',
        partNeeded: 'SYN-SY-2202',
        calibrationNeeded: 'Force sensor calibration',
      },
      {
        order: 4,
        action: 'Confirm a library syringe brand was used and flange was fully seated (frequent use error).',
      },
    ],
    postRepairTests: [
      'Plunger detection test',
      'Downstream occlusion pressure test',
      'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr',
      'Electrical safety test',
    ],
  },
  {
    id: '4.6',
    title: 'Syringe size not recognized or wrong size displayed (E-402), SYR-X1',
    applicableModels: ['SYR-X1'],
    symptoms: ['E-402', 'Syringe size error', 'Wrong syringe size shown', 'Won\'t recognize 60 mL syringe', 'Says 20 mL when 30 mL loaded', 'Barrel clamp loose', 'Syringe clamp broken'],
    steps: [
      {
        order: 1,
        action: 'Inspect barrel clamp arm. If cracked, stripped, or loose: replace barrel clamp arm SYN-SY-2302.',
        partNeeded: 'SYN-SY-2302',
      },
      {
        order: 2,
        action: 'Test all library sizes (3, 5, 10, 20, 30, 60 mL) with syringe calibration gauge set. If consistent offset across all sizes: calibrate size sensor.',
        calibrationNeeded: 'Syringe size sensor calibration',
      },
      {
        order: 3,
        action: 'If output is noisy/erratic, or still out of spec after calibration: replace size sensor potentiometer SYN-SY-2301 and calibrate.',
        partNeeded: 'SYN-SY-2301',
        calibrationNeeded: 'Syringe size sensor calibration',
      },
    ],
    postRepairTests: [
      'Syringe size detection test (all library sizes: 3, 5, 10, 20, 30, 60 mL)',
      'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr',
      'Electrical safety test',
    ],
  },
  {
    id: '4.7',
    title: 'Keypad unresponsive or key stuck (E-501)',
    applicableModels: ['LVP-X1', 'SYR-X1'],
    symptoms: ['E-501', 'Key stuck', 'Keys stick', 'Buttons not working', 'Can\'t enter rate', 'Start button doesn\'t respond', 'No buttons work', 'Keypad dead'],
    steps: [
      {
        order: 1,
        action: 'Inspect keypad surface. If individual keys are dead/sticky, worn, delaminated, or signs of fluid ingress: replace front membrane keypad (LVP: SYN-LV-5001 / SYR: SYN-SY-5001) and clean case interior.',
        partNeeded: 'SYN-LV-5001 / SYN-SY-5001',
      },
      {
        order: 2,
        action: 'If entire keypad is unresponsive (LVP-X1): inspect ribbon cable connector. Reseat or replace keypad ribbon cable SYN-LV-5002.',
        partNeeded: 'SYN-LV-5002',
      },
    ],
    postRepairTests: [
      'Keypad function test (all keys)',
      'Electrical safety test',
    ],
  },
  {
    id: '4.8',
    title: 'Housing, handle, pole clamp, bezel (physical damage)',
    applicableModels: ['LVP-X1', 'SYR-X1'],
    symptoms: ['Crack on back of pump', 'Case cracked', 'Housing broken', 'Dropped - cracked', 'Handle broken', 'Handle loose', 'Pump slides on pole', 'Pole clamp won\'t tighten', 'Display bezel broken', 'Can\'t read screen - cracked', 'Screen cover cracked'],
    steps: [
      {
        order: 1,
        action: 'Cracked case: Replace affected case half (LVP Front: SYN-LV-6001, Rear: SYN-LV-6002; SYR Complete: SYN-SY-6001). Inspect interior for fluid ingress or board impact damage. Complete full PV.',
        partNeeded: 'SYN-LV-6001 / SYN-LV-6002 / SYN-SY-6001',
      },
      {
        order: 2,
        action: 'Broken handle or stripped pole clamp: Replace carry handle (SYN-LV-6101 / SYN-SY-6101) or pole clamp assembly (SYN-LV-6102 / SYN-SY-6102).',
        partNeeded: 'SYN-LV-6101 / SYN-LV-6102 / SYN-SY-6101 / SYN-SY-6102',
      },
      {
        order: 3,
        action: 'Cracked display lens or bezel: Replace display bezel / lens (SYN-LV-6201 / SYN-SY-6201).',
        partNeeded: 'SYN-LV-6201 / SYN-SY-6201',
      },
    ],
    postRepairTests: [
      'Electrical safety test',
      'Full performance verification (PV) for any case replacement',
    ],
  },
  {
    id: '4.9',
    title: 'EMR connectivity / wireless (E-601, E-602)',
    applicableModels: ['LVP-X1', 'SYR-X1'],
    symptoms: ['E-601', 'E-602', 'Wireless error', 'Not sending to EMR', 'Not connecting to network', 'Pump not talking to Epic', 'Infusion not showing in chart', 'Intermittent EMR connection', 'No wireless'],
    steps: [
      {
        order: 1,
        action: 'Check E-602 or certificate status first: Expired or invalid certificate after server change is the most common cause. Renew certificate and re-provision device. No replacement parts required.',
      },
      {
        order: 2,
        action: 'Check firmware version: LVP-X1 firmware 3.2 has a known intermittent reconnect defect causing drops off wireless. Update firmware to 4.0 and perform 24-hour soak test.',
      },
      {
        order: 3,
        action: 'If wireless module fails diagnostic self-test or does not enumerate at boot: replace wireless communication module (LVP: SYN-LV-7001 / SYR: SYN-SY-7001) and re-apply network profile.',
        partNeeded: 'SYN-LV-7001 / SYN-SY-7001',
      },
    ],
    postRepairTests: [
      'Wireless connectivity and EMR transmission test',
      'Full performance verification (PV) if firmware updated',
      'Electrical safety test',
    ],
  },
  {
    id: '4.10',
    title: 'Battery (E-701)',
    applicableModels: ['LVP-X1', 'SYR-X1'],
    symptoms: ['E-701', 'Battery fault', 'Battery dies fast', 'Won\'t run on battery', 'Low battery alarm right away'],
    steps: [
      {
        order: 1,
        action: 'Run battery run-time discharge test (LVP: ≥ 240 min at 125 mL/hr; SYR: ≥ 300 min at 5 mL/hr).',
      },
      {
        order: 2,
        action: 'If run time is below specification (e.g. 45-110 min): replace Li-ion battery pack (LVP: SYN-LV-8001 / SYR: SYN-SY-8001).',
        partNeeded: 'SYN-LV-8001 / SYN-SY-8001',
      },
    ],
    postRepairTests: [
      'Battery run-time test',
      'Electrical safety test',
    ],
  },
];
