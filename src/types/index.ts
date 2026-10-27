export type DeviceModel = 'LVP-X1' | 'SYR-X1';

export interface Asset {
  asset_id: string;
  serial_number: string;
  device_model: DeviceModel;
  device_type: string;
  facility: string;
  firmware_version: string;
}

export interface ErrorCodeInfo {
  error_code: string;
  device_model: string;
  name: string;
  meaning: string;
}

export interface PartItem {
  part_number: string;
  device_model: DeviceModel;
  description: string;
  category: 'Pressure' | 'Flow' | 'Door' | 'Keypad' | 'Housing' | 'Syringe detection' | 'Connectivity' | 'Power';
  unit_cost_usd: number;
  lead_time_days: number;
  in_stock_qty: number;
}

export interface WorkOrder {
  work_order_id: string;
  date_reported: string;
  date_returned_to_service: string;
  facility: string;
  department: string;
  asset_id: string;
  serial_number: string;
  device_model: DeviceModel;
  device_type: string;
  firmware_version: string;
  reported_problem: string;
  error_code: string;
  tech_findings: string;
  failed_component: string;
  root_cause: string;
  part_number: string;
  part_description: string;
  qty: number | string;
  repair_action: string;
  calibration_performed: string;
  post_repair_tests: string;
  test_result: string;
  diagnose_hours: number | string;
  repair_hours: number | string;
  downtime_days: number | string;
  first_time_fix: 'Y' | 'N';
  related_prior_wo: string;
  technician_id: string;
}

export type SubsystemType =
  | 'Pressure / Occlusion'
  | 'Flow / Delivery'
  | 'Syringe Detection'
  | 'Door / Mechanical'
  | 'Keypad'
  | 'Housing / Structure'
  | 'Connectivity'
  | 'Power'
  | 'Use Error / None';

export interface RootCauseRanking {
  rank: number;
  root_cause: string;
  failed_component: string;
  count: number;
  likelihood_percent: number;
  adjusted: boolean;
  adjustment_rationale?: string;
  matching_fault_tree?: string;
}

export interface TestStep {
  step_number: number;
  type: 'reproduce' | 'inspect' | 'clean' | 'check_set' | 'check_zero' | 'calibrate' | 'replace' | 'escalation_verify';
  title: string;
  instruction: string;
  threshold_spec?: string;
  cost_tier: 'free' | 'low' | 'calibration' | 'hardware';
  invasive_tier: 'non-invasive' | 'minimal' | 'moderate' | 'invasive';
}

export interface PartRecommendation {
  part_number: string;
  description: string;
  category: string;
  unit_cost_usd: number;
  in_stock_qty: number;
  lead_time_days: number;
  qty: number;
}

export interface MisdiagnosisTrap {
  trap_name: string;
  failed_action_summary?: string; // e.g. "Cleaning failed 5 of 25 times: 3 → driver head, 2 → flange switch"
  description: string;
  prior_action_pattern: string;
  recurring_consequence: string;
  supporting_work_orders: Array<{ prior_wo: string; follow_up_wo: string; asset_id: string; summary: string }>;
  prevention_rule: string;
}

export interface EscalationAlert {
  triggered: boolean;
  asset_id: string;
  subsystem: SubsystemType;
  repair_count_12m: number;
  lifetime_repair_count: number;
  badge_text: string;
  repairs: WorkOrder[];
  rationale: string;
  recommended_action: string;
}

export interface DiagnosticCaseInput {
  model: DeviceModel;
  firmware: string;
  errorCode: string;
  reportedProblem: string;
  assetId: string;
  facility?: string;
  technicianNotes?: string;
  dateReported?: string;
}

export interface FirmwareAdjustedRankingInfo {
  firmware: string;
  count: number;
  label: string; // e.g. "Firmware-adjusted ranking (v3.2, n=12)"
  rankings: RootCauseRanking[];
  topCause: string;
  potentialSavings?: {
    action: string;
    partAvoided: PartRecommendation;
    message: string; // e.g. "Firmware update first — avoids $295 part and 10-day lead time if resolved"
  };
}

export interface DiagnosticReport {
  isTriageMode: boolean;
  caseRestatement: string;
  model: DeviceModel;
  firmware: string;
  facility?: string;
  errorCode: string;
  reportedProblem: string;
  assetId: string;
  rankings: RootCauseRanking[]; // Fleet baseline
  assetAdjustedRankings?: RootCauseRanking[]; // When escalation triggers, re-ranked using this asset's history
  firmwareAdjusted?: FirmwareAdjustedRankingInfo; // When firmware is known, n>=10, and top cause differs from fleet
  potentialSavings?: {
    action: string;
    partAvoided: PartRecommendation;
    message: string;
  };
  intakeConflict?: {
    hasConflict: boolean;
    message: string;
  };
  diagnosticSteps: TestStep[];
  topCauseActionPlan: {
    root_cause: string;
    repair_steps: string[];
    parts: PartRecommendation[];
    nextPartIfFails?: PartRecommendation; // For top cause needing no part: part for #2 cause
    required_calibrations: string[];
    post_repair_tests: string[];
    isEscalationPlan: boolean;
  };
  misdiagnosisTraps: MisdiagnosisTrap[];
  escalation: EscalationAlert;
  firmwareAdvisories: string[];
  safetyRules: string[];
}

export interface TriageReport {
  isTriageMode: true;
  banner: string;
  caseRestatement: string;
  model: DeviceModel;
  firmware: string;
  errorCode: string;
  reportedProblem: string;
  assetId: string;
  intakeChecklist: Array<{ step: number; title: string; timeEstimate: string; instruction: string; checkType: string }>;
  commonCausesWhenNone: Array<{ root_cause: string; count: number; percent: number; quickCheck: string }>;
  clinicalQuestions: string[];
  nextStepInstruction: string;
}
