import assetsData from '../data/assets.json';
import errorCodesData from '../data/errorCodes.json';
import partsData from '../data/parts.json';
import repairsData from '../data/repairs.json';
import { FAULT_TREES, GENERAL_SAFETY_RULES, GUIDE_SPECS } from '../data/troubleshootingGuide.ts';
import {
  OEM_EXPLODED_DIAGRAMS,
  OEM_MANUAL_METADATA,
  OEM_MANUAL_SECTIONS,
} from '../data/oemServiceManual.ts';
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
  OEMManualReference,
} from '../types/index.ts';

const assets: Asset[] = assetsData as unknown as Asset[];
const errorCodes: ErrorCodeInfo[] = errorCodesData as unknown as ErrorCodeInfo[];
const parts: PartItem[] = (partsData as Array<Record<string, string>>).map(p => ({
  part_number: p.part_number,
  device_model: p.device_model as DeviceModel,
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
  'Barrel clamp arm broken',
  'Battery end of life',
  'Display bezel / lens cracked',
  'Door hinge / door damage',
  'Door latch assembly worn or broken',
  'Downstream pressure sensor drift / failure',
  'Downstream pressure sensor out of calibration',
  'Drive motor / encoder failure',
  'Driver head assembly damaged',
  'EMR connectivity (certificate or wireless module)',
  'Expired or invalid network certificate',
  'Firmware 3.2 wireless reconnect defect',
  'Flow rate out of calibration',
  'Handle or pole clamp broken',
  'Housing cracked (drop / impact)',
  'Keypad ribbon cable loose or damaged',
  'Lead screw / drive nut wear',
  'Membrane keypad failure (wear or fluid ingress)',
  'No fault found / use error',
  'Plunger detection sensor / flange switch failure',
  'Plunger force (occlusion) sensor failure',
  'Plunger sensor contamination',
  'Pumping mechanism wear',
  'Stepper motor / encoder failure',
  'Syringe size sensor (potentiometer) failure',
  'Syringe size sensor out of calibration',
  'Upstream pressure sensor failure',
  'Wireless module hardware failure',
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
    case 'SYN-LV-2101': // Downstream pressure sensor
      return {
        calibrations: ['Pressure sensor calibration'],
        postRepairTests: [
          'Downstream occlusion',
          'Upstream occlusion',
          'Flow accuracy',
          'Electrical safety',
        ],
      };

    case 'SYN-SY-2101': // Syringe force sensor
      return {
        calibrations: ['Force sensor calibration'],
        postRepairTests: [
          'Downstream occlusion',
          'Flow accuracy',
          'Electrical safety',
        ],
      };

    case 'SYN-LV-2102': // Upstream pressure sensor
      return {
        calibrations: ['Pressure sensor calibration'],
        postRepairTests: [
          'Upstream occlusion test',
          'Downstream occlusion',
          'Flow accuracy',
          'Electrical safety',
        ],
      };

    case 'SYN-LV-3001': // Pumping mechanism
    case 'SYN-LV-3010': // Stepper motor with encoder
    case 'SYN-SY-3001': // Lead screw & drive nut
    case 'SYN-SY-3010': // Drive motor with encoder
      return {
        calibrations: ['Flow rate calibration'],
        postRepairTests: [
          'Flow accuracy',
          'Occlusion test',
          'Full performance verification (PV)',
          'Electrical safety',
        ],
      };

    case 'SYN-LV-4001': // Door latch
    case 'SYN-LV-4002': // Hinge pin kit
    case 'SYN-LV-4003': // Door complete
      return {
        calibrations: [],
        postRepairTests: [
          'Door sensor / latch test',
          'Downstream occlusion',
          'Electrical safety',
        ],
      };

    case 'SYN-SY-2201': // Plunger detection sensor
      return {
        calibrations: [],
        postRepairTests: [
          'Plunger detection',
          'Downstream occlusion',
          'Flow accuracy',
          'Electrical safety',
        ],
      };

    case 'SYN-SY-2202': // Driver head assembly
      return {
        calibrations: ['Force sensor calibration'],
        postRepairTests: [
          'Plunger detection',
          'Downstream occlusion',
          'Flow accuracy',
          'Electrical safety',
        ],
      };

    case 'SYN-SY-2301': // Syringe size potentiometer
    case 'SYN-SY-2302': // Barrel clamp arm
      return {
        calibrations: ['Syringe size sensor calibration'],
        postRepairTests: [
          'Syringe size detection (all sizes: 3, 5, 10, 20, 30, 60 mL)',
          'Flow accuracy',
          'Electrical safety',
        ],
      };

    case 'SYN-LV-5001':
    case 'SYN-SY-5001':
    case 'SYN-LV-5002':
      return {
        calibrations: [],
        postRepairTests: [
          'Keypad function (all keys)',
          'Electrical safety',
        ],
      };

    case 'SYN-LV-6001':
    case 'SYN-LV-6002':
    case 'SYN-SY-6001':
      return {
        calibrations: [],
        postRepairTests: [
          'Full performance verification (PV) for case replacement',
          'Electrical safety',
        ],
      };

    case 'SYN-LV-6101':
    case 'SYN-LV-6102':
    case 'SYN-SY-6101':
    case 'SYN-SY-6102':
    case 'SYN-LV-6201':
    case 'SYN-SY-6201':
      return {
        calibrations: [],
        postRepairTests: [
          'Electrical safety',
        ],
      };

    case 'SYN-LV-7001':
    case 'SYN-SY-7001':
      return {
        calibrations: [],
        postRepairTests: [
          'Wireless connectivity and EMR transmission test',
          'Electrical safety',
        ],
      };

    case 'SYN-LV-8001':
    case 'SYN-SY-8001':
      return {
        calibrations: [],
        postRepairTests: [
          'Battery run-time test',
          'Electrical safety',
        ],
      };

    default:
      return {
        calibrations: [],
        postRepairTests: ['Electrical safety'],
      };
  }
}

export function getAssetById(assetId: string): Asset | undefined {
  if (!assetId || assetId === 'not provided') return undefined;
  return assets.find(a => a.asset_id.toUpperCase() === assetId.trim().toUpperCase());
}

export function getPartByNumber(partNumber: string): PartItem | undefined {
  if (!partNumber) return undefined;
  return parts.find(p => p.part_number.toUpperCase() === partNumber.trim().toUpperCase());
}

export function getOEMManualReference(
  model: DeviceModel,
  errorCode: string,
  rootCause: string,
  topPart?: PartItem
): OEMManualReference {
  const code = (errorCode || '').toUpperCase().trim();
  const rc = (rootCause || '').toLowerCase();

  let primarySectionId = '4.2';
  let disassemblyId = '5.2';
  let diagramId = model === 'SYR-X1' ? 'diagram-6-2' : 'diagram-6-1';
  let calloutIds = [4];
  let calloutLabel = 'Callout #4 (Downstream Pressure Sensor SYN-LV-2101)';
  let verificationSectionNum = 'Section 3.4';
  let verificationName = 'Downstream Occlusion Alarm Pressure Test';
  let verificationPages = 'pp. 44–47';
  let verificationStart = 44;
  let verificationSpec = '10.0 ± 2.0 psi';
  let calibrationId: string | undefined = '7.1';

  if (code === 'E-101' || rc.includes('upstream')) {
    primarySectionId = '4.1';
    disassemblyId = '5.2';
    diagramId = 'diagram-6-1';
    calloutIds = [3];
    calloutLabel = 'Callout #3 (Upstream Pressure Transducer SYN-LV-2102)';
    verificationSectionNum = 'Section 3.5';
    verificationName = 'Upstream Occlusion Test Protocol';
    verificationPages = 'pp. 48–51';
    verificationStart = 48;
    verificationSpec = 'Alarm within 60 seconds after closing roller clamp';
    calibrationId = '7.1';
  } else if (code === 'E-102' || rc.includes('downstream') || rc.includes('pressure sensor')) {
    primarySectionId = '4.2';
    disassemblyId = '5.2';
    diagramId = model === 'SYR-X1' ? 'diagram-6-2' : 'diagram-6-1';
    calloutIds = model === 'SYR-X1' ? [2] : [4, 1];
    calloutLabel =
      model === 'SYR-X1'
        ? 'Callout #2 (Driver Head Carriage & Load Cell SYN-SY-2202)'
        : 'Callout #4 (Downstream Sensor SYN-LV-2101) & Callout #1 (Door Latch SYN-LV-4001)';
    verificationSectionNum = 'Section 3.4';
    verificationName = 'Downstream Occlusion Alarm Pressure Test';
    verificationPages = 'pp. 44–47';
    verificationStart = 44;
    verificationSpec = '10.0 ± 2.0 psi';
    calibrationId = '7.1';
  } else if (
    code === 'E-201' ||
    code === 'E-202' ||
    rc.includes('flow rate') ||
    rc.includes('pumping mechanism') ||
    rc.includes('motor') ||
    rc.includes('lead screw')
  ) {
    primarySectionId = '4.3';
    disassemblyId = '5.3';
    diagramId = model === 'SYR-X1' ? 'diagram-6-2' : 'diagram-6-1';
    calloutIds = model === 'SYR-X1' ? [5, 6] : [5, 6];
    calloutLabel =
      model === 'SYR-X1'
        ? 'Callout #5 (Lead Screw Drive Nut SYN-SY-3001) & Callout #6 (Motor SYN-SY-3010)'
        : 'Callout #5 (Pumping Mechanism SYN-LV-3001) & Callout #6 (Motor/Encoder SYN-LV-3010)';
    verificationSectionNum = 'Section 3.3';
    verificationName = 'Gravimetric Delivery Accuracy Test';
    verificationPages = 'pp. 38–43';
    verificationStart = 38;
    verificationSpec = model === 'SYR-X1' ? '±2.0% at 5 & 50 mL/hr' : '±5.0% at 25 & 125 mL/hr';
    calibrationId = '7.3';
  } else if (code === 'E-301' || rc.includes('door latch') || rc.includes('door open') || rc.includes('hinge')) {
    primarySectionId = '4.4';
    disassemblyId = '5.4';
    diagramId = 'diagram-6-1';
    calloutIds = [1, 2];
    calloutLabel = 'Callout #1 (Door Latch Assembly SYN-LV-4001) & Callout #2 (Hinge Pin SYN-LV-4002)';
    verificationSectionNum = 'Section 3.4';
    verificationName = 'Door Interlock & Occlusion Pressure Test';
    verificationPages = 'pp. 44–47';
    verificationStart = 44;
    verificationSpec = 'Zero door latch play; snap action retention';
    calibrationId = undefined;
  } else if (code === 'E-401' || rc.includes('plunger') || rc.includes('flange switch')) {
    primarySectionId = '4.5';
    disassemblyId = '5.5';
    diagramId = 'diagram-6-2';
    calloutIds = [1, 2];
    calloutLabel = 'Callout #1 (Flange Switch SYN-SY-2201) & Callout #2 (Driver Head Carriage SYN-SY-2202)';
    verificationSectionNum = 'Section 3.7';
    verificationName = 'Syringe Plunger Detection Verification';
    verificationPages = 'pp. 54–57';
    verificationStart = 54;
    verificationSpec = 'Instant recognition across 3, 5, 10, 20, 30, 60 mL syringes';
    calibrationId = '7.2';
  } else if (code === 'E-402' || rc.includes('syringe size') || rc.includes('barrel clamp')) {
    primarySectionId = '4.6';
    disassemblyId = '5.6';
    diagramId = 'diagram-6-2';
    calloutIds = [3, 4];
    calloutLabel = 'Callout #3 (Size Potentiometer SYN-SY-2301) & Callout #4 (Barrel Clamp Arm SYN-SY-2302)';
    verificationSectionNum = 'Section 3.7';
    verificationName = 'Syringe Size Potentiometer Verification';
    verificationPages = 'pp. 54–57';
    verificationStart = 54;
    verificationSpec = 'Correct size displayed across all gauge blocks (3–60 mL)';
    calibrationId = '7.2';
  } else if (code === 'E-501' || rc.includes('keypad') || rc.includes('key stuck')) {
    primarySectionId = '4.7';
    disassemblyId = '5.1';
    diagramId = 'diagram-6-3';
    calloutIds = [1];
    calloutLabel = 'Callout #1 (Front Membrane Keypad & Ribbon Cable SYN-LV-5001 / SYN-SY-5001)';
    verificationSectionNum = 'Section 3.2';
    verificationName = 'Keypad Matrix Continuity & Self-Test';
    verificationPages = 'pp. 36–37';
    verificationStart = 36;
    verificationSpec = 'All numeric, navigation, and start/stop keys respond cleanly';
    calibrationId = undefined;
  } else if (
    code === 'E-601' ||
    code === 'E-602' ||
    rc.includes('wireless') ||
    rc.includes('firmware') ||
    rc.includes('certificate')
  ) {
    primarySectionId = '4.9';
    disassemblyId = '5.7';
    diagramId = 'diagram-6-4';
    calloutIds = [1, 2];
    calloutLabel = 'Callout #1 (Wireless RF Module SYN-LV-7001) & Callout #2 (Internal Antenna SYN-LV-7002)';
    verificationSectionNum = 'Section 3.1';
    verificationName = 'EMR Connectivity & 24-Hour Soak Test';
    verificationPages = 'pp. 34–35';
    verificationStart = 34;
    verificationSpec = 'Zero dropped packets; mutual TLS handshake verified';
    calibrationId = undefined;
  } else if (code === 'E-701' || rc.includes('battery')) {
    primarySectionId = '4.10';
    disassemblyId = '5.8';
    diagramId = 'diagram-6-3';
    calloutIds = [2];
    calloutLabel = 'Callout #2 (Li-Ion Battery Pack SYN-LV-8001 / SYN-SY-8001)';
    verificationSectionNum = 'Section 3.8';
    verificationName = 'Battery Capacity Discharge Verification';
    verificationPages = 'pp. 58–58';
    verificationStart = 58;
    verificationSpec = model === 'SYR-X1' ? '≥ 300 min at 5 mL/hr' : '≥ 240 min at 125 mL/hr';
    calibrationId = undefined;
  } else if (rc.includes('case') || rc.includes('housing') || rc.includes('handle') || rc.includes('pole clamp')) {
    primarySectionId = '4.8';
    disassemblyId = '5.9';
    diagramId = 'diagram-6-3';
    calloutIds = [3, 4];
    calloutLabel = 'Callout #3 (Pole Clamp Assembly SYN-LV-6102) & Callout #4 (Carry Handle SYN-LV-6101)';
    verificationSectionNum = 'Section 2.2';
    verificationName = 'Visual & Electrical Safety Inspection';
    verificationPages = 'pp. 26–27';
    verificationStart = 26;
    verificationSpec = 'Ground continuity ≤ 0.1 Ω, leakage ≤ 100 µA';
    calibrationId = undefined;
  }

  const primarySec = OEM_MANUAL_SECTIONS.find((s) => s.id === primarySectionId) || OEM_MANUAL_SECTIONS[0];
  const disSec = OEM_MANUAL_SECTIONS.find((s) => s.id === disassemblyId);
  const diag = OEM_EXPLODED_DIAGRAMS.find((d) => d.id === diagramId);
  const calSec = calibrationId ? OEM_MANUAL_SECTIONS.find((s) => s.id === calibrationId) : undefined;

  const quickCitation = `${OEM_MANUAL_METADATA.document_id} · ${primarySec.section_number} (${primarySec.page_range})${
    disSec ? ` & ${disSec.section_number} (${disSec.page_range})` : ''
  }${diag ? ` · ${diag.figure} (${diag.title}, p. ${diag.page})` : ''}`;

  return {
    document_id: OEM_MANUAL_METADATA.document_id,
    manual_title: OEM_MANUAL_METADATA.title,
    primary_section: {
      id: primarySec.id,
      section_number: primarySec.section_number,
      title: primarySec.title,
      page_range: primarySec.page_range,
      start_page: primarySec.start_page,
    },
    disassembly_procedure: disSec
      ? {
          id: disSec.id,
          section_number: disSec.section_number,
          title: disSec.title,
          page_range: disSec.page_range,
          start_page: disSec.start_page,
          torque_specs: disSec.torque_specs,
          required_tools: disSec.required_tools,
        }
      : undefined,
    applicable_diagram: diag
      ? {
          id: diag.id,
          figure: diag.figure,
          title: diag.title,
          page: diag.page,
          callout_label: calloutLabel,
          callout_ids: calloutIds,
        }
      : undefined,
    verification_protocol: {
      section_number: verificationSectionNum,
      test_name: verificationName,
      page_range: verificationPages,
      start_page: verificationStart,
      spec_tolerance: verificationSpec,
    },
    calibration_section: calSec
      ? {
          id: calSec.id,
          section_number: calSec.section_number,
          title: calSec.title,
          page_range: calSec.page_range,
          start_page: calSec.start_page,
        }
      : undefined,
    quick_citation: quickCitation,
  };
}

export function checkIntakeConflict(
  errorCode: string,
  reportedProblem: string,
  model?: DeviceModel
): { hasConflict: boolean; message: string } {
  if (!errorCode || errorCode === 'NONE' || errorCode === 'not provided') {
    return { hasConflict: false, message: '' };
  }
  const code = errorCode.toUpperCase().trim();
  const text = (reportedProblem || '').toLowerCase();
  if (!text || text === 'not provided') {
    return { hasConflict: false, message: '' };
  }

  const conflictMessage = "Check intake: description and error code don't match";

  // Conflict 1: E-401 or E-402 (Plunger / Syringe Size) with occlusion text
  if (
    (code === 'E-401' || code === 'E-402') &&
    (text.includes('occlusion') || text.includes('kink') || text.includes('upstream') || text.includes('downstream'))
  ) {
    return { hasConflict: true, message: conflictMessage };
  }

  // Conflict 2: Occlusion error code (E-101, E-102, E-103) with non-occlusion symptoms
  if (['E-101', 'E-102', 'E-103'].includes(code)) {
    if (
      text.includes('plunger') ||
      text.includes('syringe') ||
      text.includes('wifi') ||
      text.includes('wireless') ||
      text.includes('emr') ||
      text.includes('battery') ||
      text.includes('keypad')
    ) {
      return { hasConflict: true, message: conflictMessage };
    }
  }

  // Conflict 3: Wireless/EMR error codes (E-601, E-602) with mechanical/fluid/battery/syringe symptoms
  if (['E-601', 'E-602'].includes(code)) {
    if (
      text.includes('occlusion') ||
      text.includes('plunger') ||
      text.includes('door') ||
      text.includes('battery') ||
      text.includes('flow rate') ||
      text.includes('bag emptied')
    ) {
      return { hasConflict: true, message: conflictMessage };
    }
  }

  // Conflict 4: Battery error code (E-701) with fluid/occlusion/syringe/wifi symptoms
  if (code === 'E-701') {
    if (
      text.includes('occlusion') ||
      text.includes('plunger') ||
      text.includes('door') ||
      text.includes('wifi') ||
      text.includes('wireless') ||
      text.includes('keypad')
    ) {
      return { hasConflict: true, message: conflictMessage };
    }
  }

  // Conflict 5: Keypad error code (E-501) with occlusion/plunger/battery symptoms
  if (code === 'E-501') {
    if (
      text.includes('occlusion') ||
      text.includes('plunger') ||
      text.includes('wireless') ||
      text.includes('battery')
    ) {
      return { hasConflict: true, message: conflictMessage };
    }
  }

  // Conflict 6: Door error code (E-301) with syringe/plunger/wifi/battery symptoms
  if (code === 'E-301') {
    if (
      text.includes('plunger') ||
      text.includes('syringe') ||
      text.includes('wifi') ||
      text.includes('wireless') ||
      text.includes('battery')
    ) {
      return { hasConflict: true, message: conflictMessage };
    }
  }

  // Conflict 7: Flow rate error code (E-201) with battery/wifi/keypad/plunger symptoms
  if (code === 'E-201') {
    if (
      text.includes('battery') ||
      text.includes('keypad') ||
      text.includes('wifi') ||
      text.includes('wireless') ||
      text.includes('plunger')
    ) {
      return { hasConflict: true, message: conflictMessage };
    }
  }

  // Conflict 8: Model mismatch
  if (model === 'LVP-X1' && (code === 'E-401' || code === 'E-402')) {
    return { hasConflict: true, message: conflictMessage };
  }
  if (model === 'SYR-X1' && ['E-101', 'E-102', 'E-103', 'E-201', 'E-301'].includes(code)) {
    return { hasConflict: true, message: conflictMessage };
  }

  return { hasConflict: false, message: '' };
}

export function mapComponentToSubsystem(component: string): SubsystemType {
  const c = (component || '').toLowerCase();
  // Count door latch and door repairs toward Pressure/Occlusion per escalation rules
  if (
    c.includes('pressure') ||
    c.includes('transducer') ||
    c.includes('force sensor') ||
    c.includes('latch') ||
    c.includes('door')
  ) {
    return 'Pressure / Occlusion';
  }
  if (
    c.includes('pumping') ||
    c.includes('flow') ||
    c.includes('motor') ||
    c.includes('encoder') ||
    c.includes('lead screw') ||
    c.includes('drive nut') ||
    c.includes('drive mechanism')
  ) {
    return 'Flow / Delivery';
  }
  if (
    c.includes('plunger') ||
    c.includes('syringe size') ||
    c.includes('barrel clamp') ||
    c.includes('driver head') ||
    c.includes('potentiometer')
  ) {
    return 'Syringe Detection';
  }
  if (c.includes('keypad') || c.includes('ribbon cable')) {
    return 'Keypad';
  }
  if (c.includes('case') || c.includes('bezel') || c.includes('handle') || c.includes('pole clamp')) {
    return 'Housing / Structure';
  }
  if (
    c.includes('wireless') ||
    c.includes('emr') ||
    c.includes('certificate') ||
    c.includes('network') ||
    c.includes('connectivity')
  ) {
    return 'Connectivity';
  }
  if (c.includes('battery') || c.includes('power')) {
    return 'Power';
  }
  return 'Use Error / None';
}

export function isVagueInput(reportedProblem: string, errorCode: string): boolean {
  const normCode = (errorCode || '').trim().toUpperCase();
  const isNoCode = normCode === 'NONE' || normCode === '' || normCode === 'NOT PROVIDED';

  if (!isNoCode) return false;

  const problem = (reportedProblem || '').trim().toLowerCase();
  if (!problem) return true;

  // Specific symptoms that are NOT vague
  const specificSymptomKeywords = [
    'occlusion', 'kink', 'psi', 'upstream', 'downstream',
    'plunger', 'syringe', 'barrel', 'flange', 'clamp',
    'door', 'latch', 'hinge', 'pawl',
    'key', 'keypad', 'button', 'buttons', 'start button',
    'flow', 'rate', 'ml/hr', 'bag emptied', 'fast', 'slow', 'grinding', 'motor', 'stall',
    'battery', 'charge', 'runtime', 'dies fast', 'won\'t run',
    'wireless', 'wifi', 'emr', 'epic', 'certificate', 'network', 'signal',
    'crack', 'bezel', 'handle', 'pole clamp', 'dropped', 'shattered'
  ];

  const hasSpecificKeyword = specificSymptomKeywords.some(keyword => problem.includes(keyword));
  if (hasSpecificKeyword) return false;

  const vaguePhrases = [
    'broken', 'not working', 'defective', 'pulled from room',
    'broken pls fix', 'rn says not working', 'broken - see nurse',
    'alarming, took out of service', 'alarming', 'pump bad',
    'does not work', 'error - pulled from room', 'error'
  ];

  return vaguePhrases.some(v => problem === v || problem.includes(v)) || problem.length < 15;
}

export function runTriage(input: DiagnosticCaseInput): TriageReport {
  const model = input.model;
  const firmware = input.firmware?.trim() ? input.firmware.trim() : 'not provided';
  const errorCode = input.errorCode?.trim() ? input.errorCode.trim() : 'NONE';
  const reportedProblem = input.reportedProblem?.trim() ? input.reportedProblem.trim() : 'not provided';
  const assetId = input.assetId?.trim() ? input.assetId.trim() : 'not provided';

  const caseRestatement = `Model: ${model} | Firmware: ${firmware} | Error Code: ${errorCode} | Reported Problem: ${reportedProblem} | Asset ID: ${assetId}`;

  // Find most common causes for this model when error_code is NONE
  const noneRepairs = repairs.filter(r => r.device_model === model && r.error_code === 'NONE');
  const causeCounts: Record<string, number> = {};
  noneRepairs.forEach(r => {
    causeCounts[r.root_cause] = (causeCounts[r.root_cause] || 0) + 1;
  });

  const total = noneRepairs.length || 1;
  const commonCausesWhenNone = Object.entries(causeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([cause, count]) => {
      let quickCheck = 'Visual or mechanical inspection';
      const c = cause.toLowerCase();
      if (c.includes('crack') || c.includes('housing') || c.includes('drop')) {
        quickCheck = 'Cracked case or housing impact mark — visible in 5 seconds';
      } else if (c.includes('flow') || c.includes('mechanism')) {
        quickCheck = 'Pumping mechanism wear / calibration — gravimetric flow check at 125 mL/hr';
      } else if (c.includes('door latch') || c.includes('latch')) {
        quickCheck = 'Door latch pawl worn/spring loose — push door gently while closed (3 seconds)';
      } else if (c.includes('no fault') || c.includes('use error')) {
        quickCheck = 'Use error / non-dedicated set — check dedicated tubing or library syringe (10 seconds)';
      } else if (c.includes('keypad')) {
        quickCheck = 'Keypad worn or fluid ingress — test all keys on POST (15 seconds)';
      } else if (c.includes('battery')) {
        quickCheck = 'Battery degraded — disconnect AC cord to check run indicator (10 seconds)';
      } else if (c.includes('bezel')) {
        quickCheck = 'Display bezel or lens cracked — visual inspection (3 seconds)';
      } else if (c.includes('syringe size') || c.includes('potentiometer')) {
        quickCheck = 'Syringe size potentiometer offset — insert 20 mL & 60 mL gauge syringe (30 seconds)';
      } else if (c.includes('plunger')) {
        quickCheck = 'Plunger sensor contaminated — inspect driver head for dried medication (15 seconds)';
      } else if (c.includes('pole clamp') || c.includes('handle')) {
        quickCheck = 'Pole clamp threads stripped or handle cracked — mechanical check (10 seconds)';
      }

      return {
        root_cause: cause,
        count,
        percent: Math.round((count / total) * 100),
        quickCheck,
      };
    });

  const intakeChecklist = [
    {
      step: 1,
      title: 'Visual Inspection',
      timeEstimate: '< 2 min',
      instruction: 'Examine chassis for cracked front/rear case, broken carry handle, stripped pole clamp, cracked display lens/bezel, misaligned door/hinge, and dried chemical or medication fluid ingress.',
      checkType: 'Exterior physical integrity',
    },
    {
      step: 2,
      title: 'Power-On Self-Test (POST)',
      timeEstimate: '< 1 min',
      instruction: 'Connect to verified AC line power and turn pump ON. Observe startup countdown and record any diagnostic error code (E-101 to E-701) displayed on screen.',
      checkType: 'Firmware POST self-test',
    },
    {
      step: 3,
      title: 'Alarm / Event Log Review',
      timeEstimate: '< 2 min',
      instruction: 'Access service diagnostic log via maintenance mode. Retrieve the last 5 timestamps and alarm strings leading up to removal from clinical floor.',
      checkType: 'Event log history',
    },
    {
      step: 4,
      title: 'Battery & AC Power Check',
      timeEstimate: '< 2 min',
      instruction: 'Disconnect AC mains. Confirm device remains operational on internal Li-ion battery without immediate low-battery or power failure alarm.',
      checkType: 'Power system check',
    },
    {
      step: 5,
      title: 'Reproduce Infusion Baseline',
      timeEstimate: '< 3 min',
      instruction: model === 'LVP-X1'
        ? 'Load fresh dedicated IV administration set with open roller clamp and uninhibited fluid reservoir. Command standard rate of 125 mL/hr.'
        : 'Load compatible library syringe (e.g. 20 mL or 60 mL) filled with distilled water. Engage driver head and command rate of 50 mL/hr.',
      checkType: 'Baseline reproduction run',
    },
  ];

  const clinicalQuestions = [
    'What alarm code or warning message was displayed on the screen when the pump stopped?',
    'Was the device dropped, struck during patient transport, or subjected to liquid or medication spills?',
    'Did the pump stop infusing completely, sound nuisance occlusion alarms, or deliver fluid at an inaccurate rate?',
  ];

  return {
    isTriageMode: true,
    banner: 'Not enough information to diagnose — complete intake first.',
    caseRestatement,
    model,
    firmware,
    errorCode,
    reportedProblem,
    assetId,
    intakeChecklist,
    commonCausesWhenNone,
    clinicalQuestions,
    nextStepInstruction: 'Re-run Fault Finder with the error code or specific symptom once intake is complete.',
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
  const sorted = [...assetWorkOrders].sort(
    (a, b) => new Date(a.date_reported).getTime() - new Date(b.date_reported).getTime()
  );

  // Find components replaced in last 12 months
  const recentReplaced = sorted.filter(
    (wo) => isWithin12Months(wo.date_reported) && wo.part_number
  );
  const lastReplaced = recentReplaced.length > 0 ? recentReplaced[recentReplaced.length - 1] : null;

  if (subsystem === 'Pressure / Occlusion') {
    const hasUpstream = sorted.some((w) => (w.failed_component || '').toLowerCase().includes('upstream'));
    const hasDownstream = sorted.some((w) => (w.failed_component || '').toLowerCase().includes('downstream'));
    const hasDoor = sorted.some((w) => (w.failed_component || '').toLowerCase().includes('door') || (w.failed_component || '').toLowerCase().includes('latch'));

    let sharedEvidence = `Asset ${assetId} has ${count12m} repairs in last 12 months (${lifetimeCount} lifetime) on the Pressure/Occlusion subsystem.`;
    if (hasDoor && (hasDownstream || hasUpstream)) {
      sharedEvidence += ` Recurrent door latch/hinge issues and pressure alarms indicate chassis frame deflection preventing uniform tubing compression against transducers.`;
    } else if (hasUpstream && hasDownstream) {
      sharedEvidence += ` Failures span both fluid-side (upstream) and patient-side (downstream) sensors, pointing to shared fluid ingress or sensor interface bus degradation.`;
    }

    const demoteText = lastReplaced
      ? `Demoted from fleet baseline: ${lastReplaced.part_description || 'transducer'} was replaced on ${lastReplaced.date_reported} (WO-${lastReplaced.work_order_id}); premature component re-failure is statistically improbable without shared underlying stress.`
      : `Demoted from fleet baseline: isolated sensor recalibration/replacement has repeatedly failed to hold specification.`;

    return [
      {
        rank: 1,
        root_cause: 'Shared Root Cause: Systemic Fluid Ingress / Sensor Interface Board Corrosion',
        failed_component: 'Mainboard Sensor Interface / Bus',
        count: count12m,
        likelihood_percent: 60,
        adjusted: true,
        adjustment_rationale: sharedEvidence,
      },
      {
        rank: 2,
        root_cause: 'Chassis Frame Deflection / Door Hinge Misalignment (Compression Deficit)',
        failed_component: 'Chassis / Door Hinge Assembly',
        count: Math.max(1, count12m - 1),
        likelihood_percent: 25,
        adjusted: true,
        adjustment_rationale: 'Physical frame distortion prevents uniform perpendicular tube compression across the transducer block, generating false occlusion alarms.',
      },
      {
        rank: 3,
        root_cause: 'Mainboard 5V Sensor Voltage Reference / ADC Power Rail Ripple',
        failed_component: 'Mainboard Power Regulation',
        count: 1,
        likelihood_percent: 10,
        adjusted: true,
        adjustment_rationale: 'Unstable sensor excitation rail causing intermittent zero-offset drift across multiple analog channels.',
      },
      {
        rank: 4,
        root_cause: 'Isolated Downstream Pressure Sensor Failure (Demoted)',
        failed_component: 'Pressure transducer (downstream)',
        count: 1,
        likelihood_percent: 5,
        adjusted: true,
        adjustment_rationale: demoteText,
      },
    ];
  }

  if (subsystem === 'Syringe Detection') {
    const demoteText = lastReplaced
      ? `Demoted from fleet baseline: ${lastReplaced.part_description || 'detection sensor'} was replaced on ${lastReplaced.date_reported} (WO-${lastReplaced.work_order_id}); repeated individual part replacement has failed to solve the fault.`
      : `Demoted from fleet baseline: single-component switch replacement has failed repeatedly.`;

    return [
      {
        rank: 1,
        root_cause: 'Shared Root Cause: Driver Head Carriage Internal Rail Binding / Liquid Ingress',
        failed_component: 'Driver Head Carriage Assembly',
        count: count12m,
        likelihood_percent: 60,
        adjusted: true,
        adjustment_rationale: `Asset ${assetId} has ${count12m} repairs in last 12 months (${lifetimeCount} lifetime) spanning barrel clamp arms, plunger switches, and size potentiometers. Repeated multi-component failure points to carriage mechanical binding or internal dried medication fluid ingress.`,
      },
      {
        rank: 2,
        root_cause: 'Carriage Ribbon Flex Cable Intermittent Trace Fracture',
        failed_component: 'Driver Head Ribbon Harness',
        count: Math.max(1, count12m - 1),
        likelihood_percent: 25,
        adjusted: true,
        adjustment_rationale: 'Dynamic flexing during lead screw transit causing intermittent signal dropouts to the mainboard.',
      },
      {
        rank: 3,
        root_cause: 'Lead Screw Alignment / Drive Nut Play (Carriage Backlash)',
        failed_component: 'Lead Screw / Drive Nut Assembly',
        count: 1,
        likelihood_percent: 10,
        adjusted: true,
        adjustment_rationale: 'Excessive play along chassis guide rods causing erratic flange positioning against sensor switches.',
      },
      {
        rank: 4,
        root_cause: 'Isolated Plunger Detection Sensor / Potentiometer Failure (Demoted)',
        failed_component: 'Plunger detection / Size sensor',
        count: 1,
        likelihood_percent: 5,
        adjusted: true,
        adjustment_rationale: demoteText,
      },
    ];
  }

  if (subsystem === 'Flow / Delivery') {
    return [
      {
        rank: 1,
        root_cause: 'Shared Root Cause: Stepper Motor Drive Coupling / Gearbox Play',
        failed_component: 'Drive Motor Coupling',
        count: count12m,
        likelihood_percent: 65,
        adjusted: true,
        adjustment_rationale: `Asset ${assetId} has ${count12m} repairs in last 12 months (${lifetimeCount} lifetime) on flow delivery. Recurring delivery error despite finger replacements points to motor drive shaft slippage or gearbox backlash.`,
      },
      {
        rank: 2,
        root_cause: 'Motor Driver Current Regulation Defect on Mainboard',
        failed_component: 'Mainboard Motor Driver IC',
        count: 2,
        likelihood_percent: 25,
        adjusted: true,
        adjustment_rationale: 'PWM current driver thermal instability causing intermittent step loss under clinical head pressure.',
      },
      {
        rank: 3,
        root_cause: 'Isolated Pumping Mechanism Assembly Wear (Demoted)',
        failed_component: 'Pumping mechanism',
        count: 1,
        likelihood_percent: 10,
        adjusted: true,
        adjustment_rationale: 'Demoted: mechanism recalibration and replacement have failed to stabilize flow delivery.',
      },
    ];
  }

  if (subsystem === 'Housing / Structure') {
    return [
      {
        rank: 1,
        root_cause: 'Shared Root Cause: Internal Chassis Mount Structural Fatigue / Frame Distortion from Repeated Impact',
        failed_component: 'Internal Chassis Sub-frame',
        count: count12m,
        likelihood_percent: 70,
        adjusted: true,
        adjustment_rationale: `Asset ${assetId} has ${count12m} repairs in last 12 months (${lifetimeCount} lifetime) for cracked case halves, bezel, and pole clamp. Cumulative drop shock has stripped internal screw bosses and twisted the internal aluminum chassis.`,
      },
      {
        rank: 2,
        root_cause: 'Internal PCB Shock Micro-fracture / Fluid Ingress Seepage',
        failed_component: 'Internal Electronic Assemblies',
        count: 2,
        likelihood_percent: 20,
        adjusted: true,
        adjustment_rationale: 'Cracked outer casing has compromised IPX fluid resistance, exposing internal boards to liquid cleaners.',
      },
      {
        rank: 3,
        root_cause: 'Isolated Outer Enclosure Crack (Demoted)',
        failed_component: 'Case assembly',
        count: 1,
        likelihood_percent: 10,
        adjusted: true,
        adjustment_rationale: 'Demoted: cosmetic case replacement fails to address damaged internal mounting bosses.',
      },
    ];
  }

  // Generic fallback for other subsystems
  return [
    {
      rank: 1,
      root_cause: `Shared Root Cause: ${subsystem} Subsystem Systemic Degradation`,
      failed_component: 'Subsystem Core Assembly',
      count: count12m,
      likelihood_percent: 70,
      adjusted: true,
      adjustment_rationale: `Asset ${assetId} has ${count12m} repairs in last 12 months (${lifetimeCount} lifetime). Repetitive failures indicate shared electrical or mechanical bus fault rather than isolated component wear.`,
    },
    {
      rank: 2,
      root_cause: 'Mainboard Interconnect / Harness Fatigue',
      failed_component: 'Internal Wiring Harness',
      count: 1,
      likelihood_percent: 20,
      adjusted: true,
      adjustment_rationale: 'Intermittent signal dropouts between mainboard and peripheral sensors.',
    },
    {
      rank: 3,
      root_cause: 'Isolated Component Failure (Demoted)',
      failed_component: 'Peripheral Component',
      count: 1,
      likelihood_percent: 10,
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

  if (code === 'E-601' || code === 'E-602') {
    // Troubleshooting Guide Section 4.9: EMR connectivity / wireless (E-601, E-602)
    // Sequence per Section 4.9: certificate status → firmware version/update → module diagnostics → module replacement
    steps.push({
      step_number: 1,
      type: 'inspect',
      title: 'Certificate Status & Provisioning Profile Check',
      instruction:
        'Check E-602 or certificate status first: Expired or invalid certificate after server change is the most common cause. Renew certificate and re-provision device. No parts needed.',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 2,
      type: 'inspect',
      title: 'Firmware Version & Reconnect Bug Assessment',
      instruction:
        'Check firmware version: LVP-X1 firmware 3.2 has a known intermittent reconnect defect causing drops off wireless. Update firmware to 4.0 and perform 24-hour network soak test.',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 3,
      type: 'inspect',
      title: 'Wireless Module Diagnostic Self-Test',
      instruction:
        'Run wireless module built-in diagnostic self-test in service mode and verify RF hardware enumerates cleanly at boot.',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 4,
      type: 'replace',
      title: 'Replace Wireless Communication Module',
      instruction: `If wireless module fails diagnostic self-test or does not enumerate at boot: replace wireless communication module (${
        model === 'LVP-X1' ? 'SYN-LV-7001' : 'SYN-SY-7001'
      }) and re-apply network profile.`,
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    postRepairTests = [
      'Wireless connectivity and EMR transmission test',
      'Full performance verification (PV) if firmware updated',
      'Electrical safety test',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'E-401') {
    // Troubleshooting Guide Section 4.5: Plunger not detected (E-401), SYR-X1
    // No steps or terms from other device types or fault trees. No firmware steps.
    steps.push({
      step_number: 1,
      type: 'clean',
      title: 'Clean Plunger Sensor & Driver Head First',
      instruction:
        'Clean plunger sensor and driver head first. Dried medication residue is the most common cause. Retest.',
      threshold_spec: 'Optical sensor and flange switch clear of dried residue',
      cost_tier: 'free',
      invasive_tier: 'minimal',
    });
    steps.push({
      step_number: 2,
      type: 'replace',
      title: 'Evaluate Plunger Detection Sensor / Flange Switch',
      instruction:
        'If still failing, or flange switch is intermittent or stuck closed: replace plunger detection sensor SYN-SY-2201.',
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    steps.push({
      step_number: 3,
      type: 'replace',
      title: 'Inspect Driver Head Housing & Force Sensor',
      instruction:
        'If driver head housing is cracked or flange clamp won\'t close: replace driver head assembly SYN-SY-2202 and calibrate force sensor.',
      cost_tier: 'hardware',
      invasive_tier: 'invasive',
    });
    steps.push({
      step_number: 4,
      type: 'inspect',
      title: 'Confirm Approved Library Syringe Brand & Seating',
      instruction:
        'Confirm a library syringe brand was used and flange was fully seated (frequent use error).',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    postRepairTests = [
      'Plunger detection',
      'Downstream occlusion',
      'Flow accuracy',
      'Electrical safety',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'E-102' || code === 'E-103') {
    // Troubleshooting Guide Section 4.1: Downstream occlusion alarm (E-102)
    if (model === 'LVP-X1') {
      steps.push({
        step_number: 1,
        type: 'reproduce',
        title: 'Reproduce Downstream Occlusion Alarm',
        instruction:
          'Load a new dedicated set, open all clamps, and run at 125 mL/hr. Does alarm occur with no restriction? If no alarm, inspect use errors (closed stopcock, kinked tubing, non-dedicated set).',
        cost_tier: 'free',
        invasive_tier: 'non-invasive',
      });
      steps.push({
        step_number: 2,
        type: 'inspect',
        title: 'Inspect Door and Latch Assembly',
        instruction:
          'Inspect the door and latch: does door close fully and stay closed under light pressure? A worn latch keeps the set from seating against the sensors. If not, see Section 4.4.',
        cost_tier: 'free',
        invasive_tier: 'non-invasive',
      });
      steps.push({
        step_number: 3,
        type: 'check_zero',
        title: 'Check Pressure Sensor Zero Offset',
        instruction:
          'With no pressure applied, verify if reading offset is beyond ±0.5 psi. If offset > ±0.5 psi or fluid residue on membrane, sensor is drifting.',
        threshold_spec: 'Zero spec: ±0.5 psi',
        cost_tier: 'free',
        invasive_tier: 'minimal',
      });
      steps.push({
        step_number: 4,
        type: 'calibrate',
        title: 'Occlusion Pressure Test & Calibration / Sensor Replacement',
        instruction:
          'Measure alarm point with calibrated pressure gauge (nominal: 10 ± 2 psi). Alarm within 10 ± 2 psi: no hardware fault. Out of spec but adjustable: recalibrate pressure sensor. Out of spec after calibration, no alarm by 18 psi, or fluid residue on membrane: replace downstream pressure sensor SYN-LV-2101 and calibrate.',
        threshold_spec: 'Alarm spec: 10 ± 2 psi',
        cost_tier: 'calibration',
        invasive_tier: 'moderate',
      });
      postRepairTests = [
        'Downstream occlusion',
        'Upstream occlusion',
        'Flow accuracy',
        'Electrical safety',
      ];
    } else {
      steps.push({
        step_number: 1,
        type: 'reproduce',
        title: 'Reproduce Downstream Occlusion Alarm',
        instruction:
          'Mount library syringe, open all clamps, and run at 50 mL/hr against zero restriction.',
        cost_tier: 'free',
        invasive_tier: 'non-invasive',
      });
      steps.push({
        step_number: 2,
        type: 'inspect',
        title: 'Inspect Driver Head Flange Clamp',
        instruction:
          'Inspect driver head clamp: check that clamp closes securely and holds syringe flange flush without play.',
        cost_tier: 'free',
        invasive_tier: 'non-invasive',
      });
      steps.push({
        step_number: 3,
        type: 'check_zero',
        title: 'Check Force Sensor Zero Offset',
        instruction:
          'With no force applied, verify if reading offset is beyond ±0.5 psi equivalent.',
        threshold_spec: 'Zero spec: ±0.5 psi (force sensor equivalent)',
        cost_tier: 'free',
        invasive_tier: 'minimal',
      });
      steps.push({
        step_number: 4,
        type: 'calibrate',
        title: 'Occlusion Force Test & Calibration / Sensor Replacement',
        instruction:
          'Measure alarm point with calibrated gauge (nominal: 10 ± 2 psi). Out of spec but adjustable: recalibrate force sensor. Out of spec after calibration or fluid residue: replace force sensor SYN-SY-2101 and calibrate.',
        threshold_spec: 'Alarm spec: 10 ± 2 psi',
        cost_tier: 'calibration',
        invasive_tier: 'moderate',
      });
      postRepairTests = [
        'Downstream occlusion',
        'Flow accuracy',
        'Electrical safety',
      ];
    }
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'E-101') {
    // Troubleshooting Guide Section 4.2: Upstream occlusion alarm (E-101), LVP-X1
    steps.push({
      step_number: 1,
      type: 'inspect',
      title: 'Check Upstream Setup & Line Restrictions',
      instruction:
        'Check for closed roller clamp, empty bag, or kinked line above pump (use error).',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 2,
      type: 'replace',
      title: 'Upstream Sensor Reading & Replacement',
      instruction:
        'With the set open to atmosphere, read upstream sensor via diagnostic mode. A negative or out-of-range reading: replace upstream sensor SYN-LV-2102 and calibrate.',
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    postRepairTests = [
      'Upstream occlusion test',
      'Downstream occlusion',
      'Flow accuracy',
      'Electrical safety',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'E-201' || code === 'E-202') {
    // Troubleshooting Guide Section 4.3: Flow rate inaccurate or delivery error (E-201 / E-202)
    steps.push({
      step_number: 1,
      type: 'inspect',
      title: 'Confirm Dedicated / Compatible Consumables',
      instruction:
        'Confirm a dedicated or compatible IV set (LVP) or library syringe (SYR) was used. Non-compatible sets are a common no-fault-found cause.',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 2,
      type: 'calibrate',
      title: 'Gravimetric Flow Test',
      instruction:
        model === 'LVP-X1'
          ? 'Run gravimetric flow test at specified test rates (25 and 125 mL/hr).'
          : 'Run gravimetric flow test at specified test rates (5 and 50 mL/hr).',
      threshold_spec:
        model === 'LVP-X1' ? '±5% at 25 and 125 mL/hr' : '±2% at 5 and 50 mL/hr',
      cost_tier: 'free',
      invasive_tier: 'minimal',
    });
    steps.push({
      step_number: 3,
      type: 'replace',
      title:
        model === 'LVP-X1'
          ? 'Pumping Mechanism / Motor Evaluation'
          : 'Lead Screw / Drive Motor Evaluation',
      instruction:
        model === 'LVP-X1'
          ? 'Out of spec with no visible wear: flow calibration. Visible finger or platen wear, or still out of spec after calibration: replace pumping mechanism SYN-LV-3001. Motor stall, grinding noise, erratic encoder counts, or E-202: replace motor/encoder SYN-LV-3010.'
          : 'Backlash, a dry or worn lead screw, or grinding: replace lead screw/drive nut SYN-SY-3001. Motor stall or E-202: replace drive motor SYN-SY-3010.',
      cost_tier: 'hardware',
      invasive_tier: 'invasive',
    });
    postRepairTests = [
      'Flow accuracy',
      'Downstream occlusion',
      'Full performance verification (PV)',
      'Electrical safety',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'E-301') {
    // Troubleshooting Guide Section 4.4: Door open alarm (E-301), LVP-X1
    steps.push({
      step_number: 1,
      type: 'inspect',
      title: 'Inspect Door Latch Spring, Pawl & Hinge',
      instruction: 'Inspect the latch spring, pawl, and hinge assembly.',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 2,
      type: 'replace',
      title: 'Replace Door Latch Assembly (If Broken / Worn)',
      instruction:
        'Broken spring, worn pawl, or cracked latch: replace latch assembly SYN-LV-4001.',
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    steps.push({
      step_number: 3,
      type: 'replace',
      title: 'Replace Hinge Pin or Complete Door Assembly',
      instruction:
        'Sheared hinge pin: SYN-LV-4002. Cracked door: replace door SYN-LV-4003. Note: a worn latch often shows up first as intermittent occlusion alarms because the set is not compressed against pressure sensors.',
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    postRepairTests = [
      'Door sensor / latch test',
      'Downstream occlusion',
      'Flow accuracy',
      'Electrical safety',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'E-402') {
    // Troubleshooting Guide Section 4.6: Syringe size not recognized (E-402), SYR-X1
    steps.push({
      step_number: 1,
      type: 'inspect',
      title: 'Inspect Barrel Clamp Arm Tension & Integrity',
      instruction: 'Inspect barrel clamp arm. Cracked or loose: replace barrel clamp arm SYN-SY-2302.',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 2,
      type: 'calibrate',
      title: 'Test All Library Sizes with Gauge Set',
      instruction:
        'Test all library sizes (3, 5, 10, 20, 30, 60 mL) with syringe calibration gauge set. Consistent offset across sizes: calibrate size sensor.',
      threshold_spec: 'Correct size for 3, 5, 10, 20, 30, 60 mL library syringes',
      cost_tier: 'calibration',
      invasive_tier: 'minimal',
    });
    steps.push({
      step_number: 3,
      type: 'replace',
      title: 'Replace Syringe Size Sensor Potentiometer',
      instruction:
        'Noisy or erratic readings, or still out of spec after calibration: replace size sensor potentiometer SYN-SY-2301 and calibrate.',
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    postRepairTests = [
      'Syringe size detection (all library sizes: 3, 5, 10, 20, 30, 60 mL)',
      'Flow accuracy',
      'Electrical safety',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'E-501') {
    // Troubleshooting Guide Section 4.7: Keypad unresponsive or key stuck (E-501)
    steps.push({
      step_number: 1,
      type: 'inspect',
      title: 'Inspect Keypad Surface & Replace Membrane Keypad',
      instruction: `Individual keys dead or sticky, or signs of fluid ingress: replace front membrane keypad (${
        model === 'LVP-X1' ? 'SYN-LV-5001' : 'SYN-SY-5001'
      }) and clean interior.`,
      cost_tier: 'hardware',
      invasive_tier: 'moderate',
    });
    steps.push({
      step_number: 2,
      type: 'replace',
      title: 'Inspect / Reseat Keypad Ribbon Cable',
      instruction:
        model === 'LVP-X1'
          ? 'Entire keypad dead: reseat or replace ribbon cable SYN-LV-5002.'
          : 'Inspect ribbon cable connection to main PCB and reseat connector.',
      cost_tier: 'free',
      invasive_tier: 'moderate',
    });
    postRepairTests = [
      'Keypad function test (all keys)',
      'Electrical safety',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  if (code === 'E-701') {
    // Troubleshooting Guide Section 4.10: Battery (E-701)
    steps.push({
      step_number: 1,
      type: 'calibrate',
      title: 'Battery Run-Time Discharge Test',
      instruction:
        model === 'LVP-X1'
          ? 'Run battery run-time discharge test (spec: ≥ 240 min at 125 mL/hr).'
          : 'Run battery run-time discharge test (spec: ≥ 300 min at 5 mL/hr).',
      threshold_spec: model === 'LVP-X1' ? '≥ 240 min at 125 mL/hr' : '≥ 300 min at 5 mL/hr',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    steps.push({
      step_number: 2,
      type: 'replace',
      title: 'Replace Battery Pack',
      instruction: `Below spec: replace battery pack (${
        model === 'LVP-X1' ? 'SYN-LV-8001' : 'SYN-SY-8001'
      }).`,
      cost_tier: 'hardware',
      invasive_tier: 'minimal',
    });
    postRepairTests = [
      'Battery run-time test',
      'Electrical safety',
    ];
    return { diagnosticSteps: steps, postRepairTests };
  }

  // Fallback: Section 4.8: Housing, handle, pole clamp, bezel (physical damage)
  steps.push({
    step_number: 1,
    type: 'inspect',
    title: 'Inspect & Replace Housing, Handle, Pole Clamp & Bezel',
    instruction:
      'Cracked case: replace affected case half or assembly. Inspect for fluid ingress, then run PV. Broken handle or stripped pole clamp: replace handle or clamp. Cracked display lens or bezel: replace bezel/lens.',
    cost_tier: 'hardware',
    invasive_tier: 'moderate',
  });
  postRepairTests = [
    'Electrical safety',
    'Full performance verification (PV) for case replacement',
  ];
  return { diagnosticSteps: steps, postRepairTests };
}

export function runDiagnosis(input: DiagnosticCaseInput): DiagnosticReport | TriageReport {
  let assetId = input.assetId?.trim() ? input.assetId.trim() : 'not provided';
  let model = input.model || (assetId !== 'not provided' && assetId.toUpperCase().startsWith('SY-') ? 'SYR-X1' : 'LVP-X1');
  let firmware = input.firmware?.trim() ? input.firmware.trim() : 'not provided';
  let facility = input.facility?.trim() ? input.facility.trim() : 'not provided';
  const errorCode = input.errorCode?.trim() ? input.errorCode.trim() : 'not provided';
  const reportedProblem = input.reportedProblem?.trim() ? input.reportedProblem.trim() : 'not provided';

  // If an Asset ID is selected or provided, auto-fill firmware and facility from asset registry
  if (assetId !== 'not provided') {
    const asset = getAssetById(assetId);
    if (asset) {
      if (!firmware || firmware === 'not provided') {
        firmware = asset.firmware_version;
      }
      if (!facility || facility === 'not provided') {
        facility = asset.facility;
      }
      if (!model || (model === 'LVP-X1' && asset.device_model === 'SYR-X1')) {
        model = asset.device_model;
      }
    }
  }

  // Check if vague input requires triage mode
  if (isVagueInput(reportedProblem, errorCode)) {
    return runTriage({ ...input, model, assetId, firmware, facility });
  }

  // Check intake conflict (e.g., occlusion description with E-401)
  const intakeCheck = checkIntakeConflict(errorCode, reportedProblem, model);

  // 1. Case Restatement in one line
  const caseRestatement = `Model: ${model} | Firmware: ${firmware} | Error Code: ${errorCode} | Reported Problem: ${reportedProblem} | Asset ID: ${assetId}`;

  // 2. Rank most likely root causes (up to 4) using frequency evidence from repair history
  // Filter repair history for same model and error code
  let candidateRepairs = repairs.filter(r => r.device_model === model);
  if (errorCode !== 'not provided') {
    const codeRepairs = candidateRepairs.filter(r => r.error_code === errorCode);
    if (codeRepairs.length > 0) {
      candidateRepairs = codeRepairs;
    }
  }

  // Group by root_cause
  const causeGroups: Record<string, { count: number; failed_component: string; matching_fault_tree?: string }> = {};
  candidateRepairs.forEach(r => {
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

  if (combinedNotes.includes('door') || combinedNotes.includes('latch') || combinedNotes.includes('stay closed') || combinedNotes.includes('door seems loose')) {
    targetBoostCause = 'Door latch assembly worn or broken';
    adjustmentRationale = 'Adjusted door latch assembly to top ranking because reported problem explicitly notes door/latch issues or failure to remain closed.';
  } else if (combinedNotes.includes('upstream') || combinedNotes.includes('air/upstream')) {
    targetBoostCause = 'Upstream pressure sensor failure';
    adjustmentRationale = 'Adjusted upstream pressure sensor to top ranking because intake notes specify fluid-side / upstream restriction alarms.';
  } else if (combinedNotes.includes('keypad') || combinedNotes.includes('key stuck') || combinedNotes.includes('button') || combinedNotes.includes('enter rate')) {
    targetBoostCause = 'Membrane keypad failure (wear or fluid ingress)';
    adjustmentRationale = 'Adjusted membrane keypad failure to top ranking because intake notes report unresponsive keys or stuck button contacts.';
  } else if (combinedNotes.includes('plunger')) {
    targetBoostCause = 'Plunger sensor contamination';
    adjustmentRationale = 'Adjusted plunger sensor to top ranking because intake notes report plunger recognition failure (cleaning required before replacement).';
  } else if (combinedNotes.includes('size') || combinedNotes.includes('60 ml') || combinedNotes.includes('barrel clamp')) {
    targetBoostCause = 'Syringe size sensor (potentiometer) failure';
    adjustmentRationale = 'Adjusted syringe size detection to top ranking because intake notes report incorrect syringe size recognition.';
  } else if (combinedNotes.includes('battery') || combinedNotes.includes('dies fast') || combinedNotes.includes('won\'t run')) {
    targetBoostCause = 'Battery end of life';
    adjustmentRationale = 'Adjusted battery pack to top ranking because intake notes report rapid battery depletion or failure to run on DC power.';
  } else if (combinedNotes.includes('certificate') || combinedNotes.includes('expired')) {
    targetBoostCause = 'Expired or invalid network certificate';
    adjustmentRationale = 'Adjusted network certificate to top ranking because intake indicates security handshake / authentication expiration.';
  } else if (combinedNotes.includes('case cracked') || combinedNotes.includes('housing') || combinedNotes.includes('dropped')) {
    targetBoostCause = 'Housing cracked (drop / impact)';
    adjustmentRationale = 'Adjusted housing/case damage to top ranking due to visible structural fracture from drop/impact.';
  }

  if (targetBoostCause) {
    const existingIdx = rawRankings.findIndex(r => r.root_cause.toLowerCase().includes(targetBoostCause!.toLowerCase()));
    if (existingIdx > 0) {
      const [item] = rawRankings.splice(existingIdx, 1);
      item.adjusted = true;
      item.adjustment_rationale = adjustmentRationale;
      rawRankings.unshift(item);
    } else if (existingIdx === -1) {
      // Find count from full candidate list or fleet
      const countInFleet = repairs.filter(r => r.device_model === model && r.root_cause.toLowerCase().includes(targetBoostCause!.toLowerCase())).length;
      rawRankings.unshift({
        rank: 1,
        root_cause: targetBoostCause,
        failed_component: targetBoostCause.includes('Door') ? 'Door latch' : 'Component',
        count: countInFleet,
        likelihood_percent: Math.round((countInFleet / totalMatching) * 100) || 50,
        adjusted: true,
        adjustment_rationale: adjustmentRationale,
      });
      if (rawRankings.length > 4) rawRankings.pop();
    }
  }

  // Re-number ranks
  rawRankings = rawRankings.map((r, i) => ({ ...r, rank: i + 1 }));

  // 6. Check Asset History for ESCALATION Alert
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
    // Group by subsystem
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

    assetWorkOrders.forEach((wo) => {
      const sub = mapComponentToSubsystem(wo.failed_component);
      subsystemLifetime[sub].push(wo);
      if (isWithin12Months(wo.date_reported)) {
        subsystem12m[sub].push(wo);
      }
    });

    for (const [subName, woList12m] of Object.entries(subsystem12m)) {
      if (subName === 'Use Error / None') continue;
      // Trigger escalation on 12-month count only (>= 3)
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
          rationale: `Asset ${assetId} has ${count12m} repairs on the ${sub} subsystem in the last 12 months (${countLifetime} lifetime repairs). Repetitive failures on the same functional subsystem indicate a systemic shared root cause—such as chassis frame deflection, sensor bus corrosion, or fluid ingress—rather than an isolated component failure.`,
          recommended_action: `ESCALATION MANDATE: Remove pump from service and tag immediately. Do not perform routine part replacement. Initiate root-cause review with Biomedical Engineering leadership or return to manufacturer for comprehensive chassis and PCB overhaul.`,
        };

        // Generate Asset-adjusted ranking using this asset's history
        assetAdjustedRankings = generateAssetAdjustedRankings(
          assetId,
          model,
          sub,
          count12m,
          countLifetime,
          subsystemLifetime[sub]
        );
        break;
      }
    }
  }

  // 3. Firmware-adjusted ranking calculation:
  // In code, when the asset's firmware is known, also compute the ranking filtered to model + error code + firmware version.
  // If that subset has 10 or more work orders and its top cause differs from the fleet ranking, show it first as "Firmware-adjusted ranking (v3.2, n=12)"
  let firmwareAdjusted: FirmwareAdjustedRankingInfo | undefined = undefined;
  if (firmware && firmware !== 'not provided') {
    const fwRepairs = candidateRepairs.filter((r) => r.firmware_version === firmware);
    if (fwRepairs.length >= 10) {
      const fwCounts: Record<string, number> = {};
      fwRepairs.forEach((r) => {
        fwCounts[r.root_cause] = (fwCounts[r.root_cause] || 0) + 1;
      });
      const fwRankings: RootCauseRanking[] = Object.entries(fwCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([rcName, cnt], idx) => ({
          rank: idx + 1,
          root_cause: rcName,
          failed_component: rcName,
          count: cnt,
          likelihood_percent: Math.round((cnt / fwRepairs.length) * 100),
          adjusted: true,
          adjustment_rationale: `Filtered by firmware v${firmware} (n=${fwRepairs.length})`,
        }));

      if (
        fwRankings.length > 0 &&
        rawRankings.length > 0 &&
        fwRankings[0].root_cause !== rawRankings[0].root_cause
      ) {
        const topFwCause = fwRankings[0].root_cause;
        const topPart = getPartForRootCause(topFwCause, model);
        let potentialSavings: FirmwareAdjustedRankingInfo['potentialSavings'] = undefined;
        if (!topPart) {
          const fleetPart = getPartForRootCause(rawRankings[0]?.root_cause || '', model);
          const outrankedPart =
            fleetPart || (fwRankings[1] ? getPartForRootCause(fwRankings[1].root_cause, model) : undefined);
          if (outrankedPart) {
            let actionLabel = 'No-part fix';
            if (topFwCause.toLowerCase().includes('firmware')) actionLabel = 'Firmware update';
            else if (topFwCause.toLowerCase().includes('calibrat')) actionLabel = 'Sensor calibration';
            else if (topFwCause.toLowerCase().includes('clean')) actionLabel = 'Cleaning';
            else if (topFwCause.toLowerCase().includes('certificate')) actionLabel = 'Certificate renewal';
            potentialSavings = {
              action: actionLabel,
              partAvoided: {
                ...outrankedPart,
                qty: 1,
              },
              message: `${actionLabel} first — avoids $${outrankedPart.unit_cost_usd.toFixed(0)} part and ${outrankedPart.lead_time_days}-day lead time if resolved`,
            };
          }
        }

        firmwareAdjusted = {
          firmware,
          count: fwRepairs.length,
          label: `Firmware-adjusted ranking (v${firmware}, n=${fwRepairs.length})`,
          rankings: fwRankings,
          topCause: topFwCause,
          potentialSavings,
        };
      }
    }
  }

  // 4. Action Plan for Top Cause
  // Build the action plan from the firmware-adjusted top cause if present and not in escalation mode
  const topCause =
    escalation.triggered && assetAdjustedRankings && assetAdjustedRankings.length > 0
      ? assetAdjustedRankings[0].root_cause
      : firmwareAdjusted
      ? firmwareAdjusted.topCause
      : rawRankings[0]?.root_cause || 'Downstream pressure sensor drift / failure';

  // 5. Test sequence & post-repair tests:
  // Build test sequence and post-repair tests only from the matching fault tree in troubleshooting_guide.md
  // No steps or terms from other device types or fault trees. No firmware steps unless the error code is E-601/E-602.
  let diagnosticSteps: TestStep[] = [];
  let postRepairTests: string[] = ['Electrical safety test (per facility policy)'];

  if (escalation.triggered) {
    let stepCounter = 1;
    diagnosticSteps.push({
      step_number: stepCounter++,
      type: 'escalation_verify',
      title: 'Verify & Document Fault Telemetry for Escalation',
      instruction: `Reproduce symptom under controlled bench conditions. Record exact error codes, pressure transducer telemetry, or optical encoder counts without clearing logs.`,
      threshold_spec: 'Capture full log trace prior to service shutdown',
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
    diagnosticSteps.push({
      step_number: stepCounter++,
      type: 'inspect',
      title: 'Deep Multi-Subsystem Inspection for Shared Root Cause',
      instruction: `Open casing and inspect interior for systemic fluid ingress, residue along internal ribbing, cracked chassis mounts, cable harness abrasion, or power rail ripple.`,
      threshold_spec: 'Chassis alignment & seal integrity per service manual',
      cost_tier: 'free',
      invasive_tier: 'moderate',
    });
    diagnosticSteps.push({
      step_number: stepCounter++,
      type: 'escalation_verify',
      title: 'Compile Complete Work Order History Package',
      instruction: `Export all ${escalation.repairs.length} prior work orders (${escalation.repairs.map((r) => r.work_order_id).join(', ')}) and present to Senior Biomed / Clinical Engineering leadership for replacement review.`,
      cost_tier: 'free',
      invasive_tier: 'non-invasive',
    });
  } else {
    const ftResult = buildFaultTreeSequence(model, errorCode);
    diagnosticSteps = ftResult.diagnosticSteps;
    postRepairTests = ftResult.postRepairTests;
  }

  let recommendedParts: PartRecommendation[] = [];
  let repairSteps: string[] = [];
  let requiredCalibrations: string[] = [];

  if (escalation.triggered) {
    repairSteps = [
      `DO NOT PROCEED WITH ROUTINE COMPONENT REPLACEMENT: Escalation triggered (${escalation.badge_text} on ${escalation.subsystem}).`,
      `Reproduce and record the exact fault condition, alarm logs, and pressure/voltage telemetry without clearing logs.`,
      `Perform complete internal teardown inspection to check for systemic fluid ingress, chassis frame twisting, or defective power bus.`,
      `Package device along with full service history (${escalation.repairs.map(r => r.work_order_id).join(', ')}) and submit to Biomedical Engineering leadership for root-cause review or factory overhaul.`,
    ];
    // Mention part only as "If review approves repair"
    const fallbackPart = getPartForRootCause(rawRankings[0]?.root_cause || '', model) || getPartForRootCause(topCause, model);
    if (fallbackPart) {
      recommendedParts = [{
        ...fallbackPart,
        qty: 1,
      }];
      // Pull calibration and post-repair tests for the listed part from troubleshooting_guide.md
      const partTests = getCalibrationAndPostRepairTestsForPart(fallbackPart.part_number);
      requiredCalibrations = partTests.calibrations;
      postRepairTests = partTests.postRepairTests;
    }
  } else {
    // Normal top cause plan
    const partMatch = getPartForRootCause(topCause, model);
    if (partMatch) {
      recommendedParts = [{
        ...partMatch,
        qty: 1,
      }];
      const partTests = getCalibrationAndPostRepairTestsForPart(partMatch.part_number);
      if (partTests.calibrations.length > 0) {
        requiredCalibrations = partTests.calibrations;
      }
      if (partTests.postRepairTests.length > 0) {
        postRepairTests = partTests.postRepairTests;
      }
    }

    // Determine repair steps and calibrations based on root cause
    const planDetails = getPlanDetailsForRootCause(topCause, model);
    repairSteps = planDetails.steps;
    if (requiredCalibrations.length === 0) {
      requiredCalibrations = planDetails.calibrations;
    }
  }

  // When the top cause needs no part, show "If this fails, next part:" with the part for the #2 cause
  let nextPartIfFails: PartRecommendation | undefined = undefined;
  if (!escalation.triggered && recommendedParts.length === 0) {
    const activeRankings = firmwareAdjusted ? firmwareAdjusted.rankings : rawRankings;
    const secondCause = activeRankings[1]?.root_cause;
    if (secondCause) {
      const p2 = getPartForRootCause(secondCause, model);
      if (p2) {
        nextPartIfFails = { ...p2, qty: 1 };
      }
    }
  }

  // Potential savings when a no-part fix outranks a part
  let potentialSavings = firmwareAdjusted?.potentialSavings;
  if (!potentialSavings && !escalation.triggered && recommendedParts.length === 0) {
    const activeRankings = firmwareAdjusted ? firmwareAdjusted.rankings : rawRankings;
    const outrankedPart =
      (rawRankings[0]?.root_cause !== topCause ? getPartForRootCause(rawRankings[0]?.root_cause || '', model) : undefined) ||
      (activeRankings[1] ? getPartForRootCause(activeRankings[1].root_cause, model) : undefined);

    if (outrankedPart) {
      let actionLabel = 'Procedural fix';
      if (topCause.toLowerCase().includes('firmware')) actionLabel = 'Firmware update';
      else if (topCause.toLowerCase().includes('calibrat')) actionLabel = 'Sensor calibration';
      else if (topCause.toLowerCase().includes('clean')) actionLabel = 'Cleaning';
      else if (topCause.toLowerCase().includes('certificate')) actionLabel = 'Certificate renewal';
      potentialSavings = {
        action: actionLabel,
        partAvoided: {
          ...outrankedPart,
          qty: 1,
        },
        message: `${actionLabel} first — avoids $${outrankedPart.unit_cost_usd.toFixed(0)} part and ${outrankedPart.lead_time_days}-day lead time if resolved`,
      };
    }
  }

  // 6. Misdiagnosis Traps (From Historical Work Order Failures)
  const misdiagnosisTraps = getMisdiagnosisTrapsForCase(topCause, model, errorCode, reportedProblem);

  // 7. Firmware-Related Patterns
  const firmwareAdvisories: string[] = [];
  if (model === 'LVP-X1' && (firmware === '3.2' || combinedNotes.includes('wireless') || combinedNotes.includes('emr') || combinedNotes.includes('epic'))) {
    if (firmware === '3.2') {
      firmwareAdvisories.push(
        'CRITICAL FIRMWARE BUG (LVP-X1 v3.2): Firmware version 3.2 possesses a documented intermittent wireless reconnect defect that drops communication with EMR / Epic. Per Service Guide Section 4.9 and work orders WO-26138, WO-26271, WO-26441, WO-26474, and WO-26568, update firmware to v4.0 immediately and conduct a 24-hour network soak test.'
      );
    } else if (firmware === 'not provided') {
      firmwareAdvisories.push(
        'FIRMWARE VERIFICATION ADVISORY: For LVP-X1 connectivity complaints, verify device firmware. If unit is running firmware 3.2, upgrade to version 4.0 to resolve the known wireless reconnect defect before replacing hardware.'
      );
    }
  }

  const oemManual = getOEMManualReference(
    model,
    errorCode,
    topCause,
    recommendedParts[0] ? getPartByNumber(recommendedParts[0].part_number) : undefined
  );

  // Annotate diagnostic steps with OEM Technical Service Manual citations
  diagnosticSteps.forEach((st) => {
    if (!st.manual_ref) {
      if (st.type === 'clean' || st.instruction.toLowerCase().includes('clean')) {
        st.manual_ref = 'Manual §2.3 (Cleaning), p. 28';
      } else if (st.type === 'calibrate' || st.instruction.toLowerCase().includes('calibrate')) {
        st.manual_ref = oemManual.calibration_section
          ? `Manual ${oemManual.calibration_section.section_number}, p. ${oemManual.calibration_section.start_page}`
          : 'Manual §7.1, p. 200';
      } else if (st.type === 'replace' || st.instruction.toLowerCase().includes('replace')) {
        st.manual_ref = oemManual.disassembly_procedure
          ? `Manual ${oemManual.disassembly_procedure.section_number}, p. ${oemManual.disassembly_procedure.start_page}`
          : 'Manual §5.2, p. 122';
      } else if (st.type === 'escalation_verify') {
        st.manual_ref = 'Manual §2.1 (Inspection), p. 22';
      } else {
        st.manual_ref = oemManual.verification_protocol
          ? `Manual ${oemManual.verification_protocol.section_number}, p. ${oemManual.verification_protocol.start_page}`
          : 'Manual §3.4, p. 44';
      }
    }
  });

  return {
    isTriageMode: false,
    caseRestatement,
    model,
    firmware,
    facility,
    errorCode,
    reportedProblem,
    assetId,
    rankings: rawRankings, // Fleet baseline
    assetAdjustedRankings, // Asset-adjusted ranking when escalation triggers
    firmwareAdjusted, // Firmware-adjusted ranking (when firmware is known, n>=10, and top cause differs)
    potentialSavings,
    intakeConflict: intakeCheck.hasConflict ? intakeCheck : undefined,
    oemManual,
    diagnosticSteps,
    topCauseActionPlan: {
      root_cause: topCause,
      repair_steps: repairSteps,
      parts: recommendedParts,
      nextPartIfFails,
      required_calibrations: requiredCalibrations,
      post_repair_tests: postRepairTests,
      isEscalationPlan: escalation.triggered,
    },
    misdiagnosisTraps,
    escalation,
    firmwareAdvisories,
    safetyRules: GENERAL_SAFETY_RULES,
  };
}

function getPartForRootCause(rootCause: string, model: DeviceModel): PartItem | undefined {
  const rc = rootCause.toLowerCase();
  if (rc.includes('downstream pressure') || rc.includes('pressure sensor drift')) {
    return getPartByNumber(model === 'LVP-X1' ? 'SYN-LV-2101' : 'SYN-SY-2101');
  }
  if (rc.includes('upstream pressure') || rc.includes('upstream sensor')) {
    return getPartByNumber('SYN-LV-2102');
  }
  if (rc.includes('plunger force') || rc.includes('force sensor')) {
    return getPartByNumber('SYN-SY-2101');
  }
  if (rc.includes('door latch') || rc.includes('latch assembly')) {
    return getPartByNumber('SYN-LV-4001');
  }
  if (rc.includes('hinge pin')) {
    return getPartByNumber('SYN-LV-4002');
  }
  if (rc.includes('door damage') || rc.includes('door hinge') || rc.includes('complete door')) {
    return getPartByNumber('SYN-LV-4003');
  }
  if (rc.includes('pumping mechanism')) {
    return getPartByNumber('SYN-LV-3001');
  }
  if (rc.includes('stepper motor') || rc.includes('motor / encoder') || rc.includes('drive motor')) {
    return getPartByNumber(model === 'LVP-X1' ? 'SYN-LV-3010' : 'SYN-SY-3010');
  }
  if (rc.includes('lead screw') || rc.includes('drive nut')) {
    return getPartByNumber('SYN-SY-3001');
  }
  if (rc.includes('driver head')) {
    return getPartByNumber('SYN-SY-2202');
  }
  if (rc.includes('plunger detection sensor') || rc.includes('flange switch')) {
    return getPartByNumber('SYN-SY-2201');
  }
  if (rc.includes('barrel clamp arm')) {
    return getPartByNumber('SYN-SY-2302');
  }
  if (rc.includes('syringe size sensor') || rc.includes('potentiometer')) {
    return getPartByNumber('SYN-SY-2301');
  }
  if (rc.includes('membrane keypad') || rc.includes('keypad failure')) {
    return getPartByNumber(model === 'LVP-X1' ? 'SYN-LV-5001' : 'SYN-SY-5001');
  }
  if (rc.includes('ribbon cable')) {
    return getPartByNumber('SYN-LV-5002');
  }
  if (rc.includes('rear case')) {
    return getPartByNumber('SYN-LV-6002');
  }
  if (rc.includes('front case') || rc.includes('case assembly') || rc.includes('housing cracked')) {
    return getPartByNumber(model === 'LVP-X1' ? 'SYN-LV-6001' : 'SYN-SY-6001');
  }
  if (rc.includes('carry handle')) {
    return getPartByNumber(model === 'LVP-X1' ? 'SYN-LV-6101' : 'SYN-SY-6101');
  }
  if (rc.includes('pole clamp')) {
    return getPartByNumber(model === 'LVP-X1' ? 'SYN-LV-6102' : 'SYN-SY-6102');
  }
  if (rc.includes('display bezel') || rc.includes('bezel')) {
    return getPartByNumber(model === 'LVP-X1' ? 'SYN-LV-6201' : 'SYN-SY-6201');
  }
  if (rc.includes('wireless module hardware') || rc.includes('wireless communication module')) {
    return getPartByNumber(model === 'LVP-X1' ? 'SYN-LV-7001' : 'SYN-SY-7001');
  }
  if (rc.includes('battery')) {
    return getPartByNumber(model === 'LVP-X1' ? 'SYN-LV-8001' : 'SYN-SY-8001');
  }
  return undefined;
}

function getPlanDetailsForRootCause(rootCause: string, model: DeviceModel) {
  const rc = rootCause.toLowerCase();

  if (rc.includes('downstream pressure sensor drift') || rc.includes('downstream pressure sensor out of calibration')) {
    if (rc.includes('out of calibration')) {
      return {
        steps: [
          'Connect pump to service diagnostic console.',
          'Zero transducer with set open to atmosphere (target offset: 0.0 ± 0.5 psi).',
          'Apply 10.0 psi via calibrated pressure syringe and verify digital readout.',
          'Perform electronic pressure calibration and save values to EEPROM.',
        ],
        calibrations: ['Pressure sensor calibration'],
        tests: [
          'Downstream occlusion pressure test (10 ± 2 psi)',
          model === 'LVP-X1' ? 'Upstream occlusion test' : 'Plunger force test',
          'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr',
        ],
      };
    } else {
      return {
        steps: [
          `De-energize pump and disconnect AC power. Remove chassis screws per manufacturer service manual.`,
          `Disconnect transducer flex connector from main PCB. Inspect seating area for fluid residue.`,
          `Install new downstream pressure sensor assembly (${model === 'LVP-X1' ? 'SYN-LV-2101' : 'SYN-SY-2101'}). Torque fasteners per manufacturer service manual.`,
          `Perform electronic pressure sensor zero and span calibration.`,
        ],
        calibrations: ['Pressure sensor calibration'],
        tests: [
          'Downstream occlusion pressure test (10 ± 2 psi)',
          model === 'LVP-X1' ? 'Upstream occlusion test' : 'Plunger force test',
          'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr',
        ],
      };
    }
  }

  if (rc.includes('upstream pressure sensor')) {
    return {
      steps: [
        'Open pump enclosure per manufacturer service manual.',
        'Disconnect upstream pressure transducer harness.',
        'Install replacement upstream sensor assembly (SYN-LV-2102).',
        'Perform upstream pressure calibration in service menu.',
      ],
      calibrations: ['Pressure sensor calibration'],
      tests: [
        'Upstream occlusion detection test (alarm within 60 s of closed clamp)',
        'Downstream occlusion pressure test',
        'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr',
      ],
    };
  }

  if (rc.includes('door latch assembly') || rc.includes('door')) {
    return {
      steps: [
        'Release latch retaining pins and remove damaged door latch assembly (latch, spring, pawl).',
        'Install new door latch assembly (SYN-LV-4001). Verify smooth spring return.',
        'Confirm door closes fully and holds tight seal against pressure transducers under light hand pressure.',
      ],
      calibrations: [],
      tests: [
        'Door sensor / latch function test',
        'Downstream occlusion pressure test',
        'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr',
      ],
    };
  }

  if (rc.includes('plunger sensor contamination')) {
    return {
      steps: [
        'Clean plunger sensor face and driver head cavity with 70% isopropyl alcohol wipe.',
        'Ensure all dried medication residue is completely dissolved and removed.',
        'Test plunger flange switch mechanical actuation and continuity.',
      ],
      calibrations: [],
      tests: [
        'Plunger detection test with library syringes',
        'Downstream occlusion pressure test',
      ],
    };
  }

  if (rc.includes('plunger detection sensor / flange switch')) {
    return {
      steps: [
        'Disassemble driver head housing per manufacturer service manual.',
        'Remove defective plunger detection sensor switch assembly.',
        'Install new plunger detection sensor / flange switch (SYN-SY-2201).',
        'Reassemble driver head and verify flange latch engagement.',
      ],
      calibrations: [],
      tests: [
        'Plunger detection test',
        'Downstream occlusion pressure test',
        'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr',
      ],
    };
  }

  if (rc.includes('driver head assembly damaged')) {
    return {
      steps: [
        'Remove driver head carriage from lead screw drive nut.',
        'Install new driver head assembly (SYN-SY-2202).',
        'Connect internal wiring harness and calibrate integrated force sensor.',
      ],
      calibrations: ['Force sensor calibration'],
      tests: [
        'Plunger detection test',
        'Downstream occlusion pressure test (10 ± 2 psi)',
        'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr',
      ],
    };
  }

  if (rc.includes('pumping mechanism wear') || rc.includes('flow rate out of calibration')) {
    if (rc.includes('out of calibration')) {
      return {
        steps: [
          'Inspect peristaltic fingers and platen for mechanical grooving or cracking.',
          'Execute gravimetric flow rate calibration at 25 and 125 mL/hr using precision analytical balance.',
          'Store updated step multiplier table in pump NVRAM.',
        ],
        calibrations: ['Flow rate calibration'],
        tests: [
          'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr (spec ±5%)',
          'Downstream occlusion pressure test',
        ],
      };
    } else {
      return {
        steps: [
          'Remove front bezel and disconnect motor drive coupling.',
          'Remove worn pumping mechanism assembly (peristaltic fingers + platen).',
          'Install replacement pumping mechanism assembly (SYN-LV-3001). Torque fasteners per manufacturer service manual.',
          'Execute flow rate calibration.',
        ],
        calibrations: ['Flow rate calibration'],
        tests: [
          'Flow rate accuracy test (gravimetric) at 25 and 125 mL/hr (spec ±5%)',
          'Downstream occlusion pressure test',
          'Upstream occlusion test',
          'Full performance verification (PV)',
        ],
      };
    }
  }

  if (rc.includes('lead screw') || rc.includes('drive nut')) {
    return {
      steps: [
        'Remove syringe cradle and disengage carriage from chassis guide rails.',
        'Replace lead screw and drive nut assembly (SYN-SY-3001).',
        'Lubricate bearing points per manufacturer service manual specifications.',
        'Perform flow rate calibration.',
      ],
      calibrations: ['Flow rate calibration'],
      tests: [
        'Flow rate accuracy test (gravimetric) at 5 and 50 mL/hr (spec ±2%)',
        'Downstream occlusion pressure test',
        'Full performance verification (PV)',
      ],
    };
  }

  if (rc.includes('syringe size sensor')) {
    return {
      steps: [
        'Disassemble barrel clamp arm assembly.',
        'Replace syringe size potentiometer sensor (SYN-SY-2301).',
        'Calibrate size sensor using certified gauge set (3, 5, 10, 20, 30, 60 mL).',
      ],
      calibrations: ['Syringe size sensor calibration'],
      tests: [
        'Syringe size detection test across all library sizes (3, 5, 10, 20, 30, 60 mL)',
        'Flow rate accuracy test',
      ],
    };
  }

  if (rc.includes('membrane keypad')) {
    return {
      steps: [
        'Peel damaged membrane keypad from front enclosure bezel.',
        'Clean bezel surface with solvent to remove adhesive residue and inspect for fluid ingress.',
        'Align and adhere replacement front membrane keypad (LVP: SYN-LV-5001 / SYR: SYN-SY-5001).',
        'Seat ribbon cable firmly into ZIF socket on main PCB.',
      ],
      calibrations: [],
      tests: [
        'Keypad function test (verify all numeric, navigation, and start/stop keys)',
      ],
    };
  }

  if (rc.includes('certificate')) {
    return {
      steps: [
        'Connect pump to authorized clinical engineering provisioning network via USB service dongle.',
        'Install renewed enterprise root CA and client network certificate.',
        'Re-provision device profile and execute EMR mutual TLS handshake.',
      ],
      calibrations: [],
      tests: [
        'Wireless connectivity and EMR transmission test',
      ],
    };
  }

  if (rc.includes('wireless module')) {
    return {
      steps: [
        'Open pump rear enclosure per manufacturer service manual.',
        'Remove defective wireless communication module (LVP: SYN-LV-7001 / SYR: SYN-SY-7001).',
        'Install replacement wireless module and securely attach RF antenna connector.',
        'Apply facility network profile and verify EMR handshake.',
      ],
      calibrations: [],
      tests: [
        'Wireless connectivity and EMR transmission test',
      ],
    };
  }

  if (rc.includes('firmware')) {
    return {
      steps: [
        'Update firmware to 4.0; 24-hour network soak test.',
        'Verify wireless reconnect stability and EMR mutual TLS handshake.',
      ],
      calibrations: [],
      tests: [
        'Wireless connectivity and EMR transmission test',
        'Full performance verification (PV) if firmware updated',
        'Electrical safety test',
      ],
    };
  }

  if (rc.includes('battery')) {
    return {
      steps: [
        'Open battery compartment door.',
        'Disconnect battery harness and remove depleted Li-ion pack.',
        'Install new battery pack (LVP: SYN-LV-8001 / SYR: SYN-SY-8001).',
        'Connect to AC mains and verify normal charge cycle.',
      ],
      calibrations: [],
      tests: [
        'Battery run-time test (LVP: ≥ 240 min at 125 mL/hr; SYR: ≥ 300 min at 5 mL/hr)',
      ],
    };
  }

  // Generic fallback
  return {
    steps: [
      'Inspect affected subsystem per manufacturer service manual.',
      'Replace worn or damaged components as indicated by diagnostic tests.',
      'Perform required subsystem calibration per manufacturer service manual.',
    ],
    calibrations: [],
    tests: ['Full performance verification (PV)'],
  };
}

function getMisdiagnosisTrapsForCase(
  topCause: string,
  model: DeviceModel,
  errorCode: string,
  problem: string
): MisdiagnosisTrap[] {
  const traps: MisdiagnosisTrap[] = [];
  const combined = `${topCause} ${errorCode} ${problem}`.toLowerCase();

  // Helper to build group counts and work-order pairs for an action
  const buildActionTrap = (
    actionFilter: (r: WorkOrder) => boolean,
    trapName: string,
    desc: string,
    rule: string
  ): MisdiagnosisTrap | null => {
    const matchingRepairs = repairs.filter((r) => r.device_model === model && actionFilter(r));
    const totalAttempts = matchingRepairs.length;
    const failures = matchingRepairs.filter((r) => r.first_time_fix === 'N');
    if (failures.length === 0) return null;

    const followUpGroups: Record<string, number> = {};
    const pairs: MisdiagnosisTrap['supporting_work_orders'] = [];

    failures.forEach((prior) => {
      const assetHistory = repairsByAsset[prior.asset_id] || [];
      const idx = assetHistory.findIndex((x) => x.work_order_id === prior.work_order_id);
      const next = idx >= 0 && idx < assetHistory.length - 1 ? assetHistory[idx + 1] : null;

      let followUpName = next ? next.root_cause || next.failed_component : 'unresolved fault';
      // Group into clean technician categories
      if (followUpName.toLowerCase().includes('driver head')) followUpName = 'driver head';
      else if (
        followUpName.toLowerCase().includes('flange switch') ||
        followUpName.toLowerCase().includes('plunger detection')
      )
        followUpName = 'flange switch';
      else if (
        followUpName.toLowerCase().includes('downstream pressure') ||
        followUpName.toLowerCase().includes('pressure sensor drift')
      )
        followUpName = 'pressure sensor';
      else if (
        followUpName.toLowerCase().includes('pumping mechanism') ||
        followUpName.toLowerCase().includes('finger')
      )
        followUpName = 'pumping mechanism';
      else if (followUpName.toLowerCase().includes('ribbon cable')) followUpName = 'ribbon cable';
      else if (
        followUpName.toLowerCase().includes('potentiometer') ||
        followUpName.toLowerCase().includes('size sensor')
      )
        followUpName = 'size sensor';
      else if (followUpName.toLowerCase().includes('wireless module')) followUpName = 'wireless module';
      else if (followUpName.toLowerCase().includes('door latch')) followUpName = 'door latch';

      followUpGroups[followUpName] = (followUpGroups[followUpName] || 0) + 1;

      if (next) {
        pairs.push({
          prior_wo: prior.work_order_id,
          follow_up_wo: next.work_order_id,
          asset_id: prior.asset_id,
          summary: `${prior.work_order_id} (${prior.repair_action || prior.root_cause}) → ${
            next.work_order_id
          } (${next.root_cause})`,
        });
      }
    });

    const breakdown = Object.entries(followUpGroups)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${v} → ${k}`)
      .join(', ');

    let actionLabel = 'Action';
    if (trapName.toLowerCase().includes('clean')) actionLabel = 'Cleaning';
    else if (trapName.toLowerCase().includes('flow')) actionLabel = 'Flow calibration';
    else if (trapName.toLowerCase().includes('keypad')) actionLabel = 'Keypad replacement';
    else if (trapName.toLowerCase().includes('size')) actionLabel = 'Size calibration';
    else if (trapName.toLowerCase().includes('certificate')) actionLabel = 'Certificate renewal';
    else actionLabel = 'Recalibration';

    const failedActionSummary = `${actionLabel} did not hold in ${failures.length} of ${totalAttempts} cases (${breakdown})`;

    return {
      trap_name: trapName,
      failed_action_summary: failedActionSummary,
      description: desc,
      prior_action_pattern: `${actionLabel} performed on recurring defect (first_time_fix = "N")`,
      recurring_consequence: `Device returned within 30 days requiring component replacement (${breakdown}).`,
      supporting_work_orders: pairs,
      prevention_rule: rule,
    };
  };

  // Trap 1: Downstream sensor recalibration vs persistent drift/contamination (LVP-X1 E-102)
  if (
    combined.includes('pressure') ||
    combined.includes('occlusion') ||
    combined.includes('e-102') ||
    combined.includes('e-103')
  ) {
    const t = buildActionTrap(
      (r) =>
        (r.repair_action || '').toLowerCase().includes('recalibrated downstream') ||
        (r.root_cause || '').toLowerCase().includes('pressure sensor out of cal'),
      'Recalibrating Drifting Pressure Transducer Instead of Replacing',
      'Recalibrating a pressure sensor whose zero offset is drifting or contaminated with fluid residue provides only temporary relief. The sensor inevitably drifts back out of specification within weeks, triggering recurring nuisance occlusion alarms.',
      'Always check zero offset and membrane cleanliness first. If zero offset exceeds ±0.5 psi, does not hold zero, or shows any fluid staining, REPLACE the sensor rather than recalibrating.'
    );
    if (t) traps.push(t);
  }

  // Trap 2: Cleaning plunger sensor when driver head is cracked (SYR-X1 E-401 / E-102 / NONE)
  if (
    model === 'SYR-X1' &&
    (combined.includes('plunger') || combined.includes('e-401') || combined.includes('driver head'))
  ) {
    const t = buildActionTrap(
      (r) =>
        (r.repair_action || '').toLowerCase().includes('clean') ||
        (r.root_cause || '').toLowerCase().includes('contamination'),
      'Cleaning Plunger Sensor When Driver Head Assembly is Structurally Cracked',
      'Cleaning dried medication from the plunger sensor will temporarily pass bench testing, but if the driver head plastic has a hairline crack or the flange clamp spring is bent, the pump fails on the clinical unit under infusion load.',
      'Under magnification, inspect the driver head housing for hairline stress fractures and verify the flange clamp positively latches before assuming cleaning alone solved the problem.'
    );
    if (t) traps.push(t);
  }

  // Trap 3: Recalibrating flow rate when peristaltic fingers or platen are mechanically worn (LVP-X1 E-201)
  if (
    model === 'LVP-X1' &&
    (combined.includes('flow') ||
      combined.includes('rate') ||
      combined.includes('pumping') ||
      combined.includes('e-201') ||
      combined.includes('bag emptied'))
  ) {
    const t = buildActionTrap(
      (r) => (r.repair_action || '').toLowerCase().includes('flow rate calibration'),
      'Flow Calibration Masking Pumping Mechanism Finger / Platen Wear',
      'Recalibrating delivery rate when linear peristaltic fingers or the platen have physical groove wear temporarily shifts flow rate into spec at one delivery rate, but accuracy rapidly degrades at high rates or under backpressure.',
      'Inspect peristaltic finger tips and platen face under bright light for grooving. If flow error exceeds ±6% or wear is visible, replace mechanism assembly SYN-LV-3001 instead of calibrating.'
    );
    if (t) traps.push(t);
  }

  // Trap 4: Replacing keypad when ribbon cable is unseated or damaged (E-501)
  if (combined.includes('keypad') || combined.includes('e-501') || combined.includes('buttons')) {
    const t = buildActionTrap(
      (r) => (r.repair_action || '').toLowerCase().includes('front membrane keypad'),
      'Replacing Membrane Keypad When Ribbon Cable is Unseated / Damaged',
      'Technicians often assume a dead keypad requires full front membrane replacement, overlooking that the ZIF ribbon cable connector has worked loose or suffered trace fracture at the board entry.',
      'If multiple adjacent keys or the entire keypad is dead, inspect and reseat the ribbon cable connector first before replacing the membrane.'
    );
    if (t) traps.push(t);
  }

  // Trap 5: Calibrating syringe size sensor when potentiometer track is worn (SYR-X1 E-402)
  if (
    model === 'SYR-X1' &&
    (combined.includes('size') || combined.includes('e-402') || combined.includes('potentiometer'))
  ) {
    const t = buildActionTrap(
      (r) => (r.repair_action || '').toLowerCase().includes('syringe size sensor calibration'),
      'Recalibrating Syringe Size Sensor When Potentiometer Track is Worn / Noisy',
      'Calibrating a worn size potentiometer masks dead spots on the wiper track. The pump passes single-point gauge check but fails when a nurse mounts a different size syringe (e.g. 60 mL read as 20 mL).',
      'Sweep the barrel clamp arm continuously while monitoring analog voltage. If reading jumps or has non-linear steps, replace potentiometer SYN-SY-2301.'
    );
    if (t) traps.push(t);
  }

  // Trap 6: Recalibrating occlusion when door latch is actually loose (LVP-X1 E-102 / E-301)
  if (
    model === 'LVP-X1' &&
    (combined.includes('door') ||
      combined.includes('occlusion') ||
      combined.includes('e-102') ||
      combined.includes('e-301'))
  ) {
    const t = buildActionTrap(
      (r) =>
        r.asset_id === 'LV-1064' ||
        ((r.repair_action || '').toLowerCase().includes('recalibrated') &&
          (r.tech_findings || '').toLowerCase().includes('door')),
      'Downstream Pressure Recalibration on Intermittent Door Latch Fault',
      'A worn latch pawl or fatigued door spring causes the door to ride slightly ajar under vibration. The IV tubing does not press firmly against the pressure sensors, manifesting as intermittent occlusion alarms.',
      'Always test door latch retention before pressure sensor calibration. If the door opens under light pressure, replace latch assembly SYN-LV-4001 first.'
    );
    if (t) traps.push(t);
  }

  // Trap 7: Certificate renewal when wireless module hardware has failed (E-601)
  if (combined.includes('e-601') || combined.includes('wireless') || combined.includes('certificate')) {
    const t = buildActionTrap(
      (r) => (r.repair_action || '').toLowerCase().includes('network certificate'),
      'Certificate Re-provisioning Masking Wireless Hardware Failure',
      'BMETs often assume all wireless disconnects are TLS certificate expirations, repeatedly re-installing certificates while missing that the internal RF wireless module is intermittently failing self-test.',
      'Perform built-in wireless module diagnostics at boot. If module fails self-test or fails to enumerate, replace wireless module SYN-LV-7001 / SYN-SY-7001 instead of re-installing certificates.'
    );
    if (t) traps.push(t);
  }

  return traps;
}
