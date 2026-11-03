import React from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  FileText,
  Layers,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { DiagnosticCaseInput, DeviceModel } from '../types/index.ts';

interface HomeViewProps {
  onNavigateTab: (tab: string) => void;
  onSelectCasePreset: (preset: DiagnosticCaseInput) => void;
  onSwitchToTriageWithCase?: (preset: DiagnosticCaseInput) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigateTab,
  onSelectCasePreset,
  onSwitchToTriageWithCase,
}) => {
  // Pre-configured test scenarios for easy 1-click navigation
  const quickScenarios: Array<{
    id: string;
    title: string;
    model: DeviceModel;
    code: string;
    description: string;
    highlight: string;
    isTriage?: boolean;
    caseData: DiagnosticCaseInput;
  }> = [
    {
      id: 'escalation-pm1037',
      title: 'PM-1037: Repeat Occlusion Alarm',
      model: '8100',
      code: 'EV-101',
      description: 'Check IV set alarm, no restriction. Asset PM-1037 has 4 repeat repairs in last 12 months.',
      highlight: 'Mandatory Clinical Lockout Alert Active',
      caseData: {
        model: '8100',
        firmware: '9.14.0-sim',
        errorCode: 'EV-101',
        reportedProblem: 'Check IV set alarm, no restriction',
        assetId: 'PM-1037',
        facility: 'Facility-North',
        technicianNotes: 'Recurring occlusion alarms during infusion; tubing inspected and clear',
      },
    },
    {
      id: 'calibrate-replace-pm1035',
      title: 'PM-1035: Calibrate-Then-Replace History',
      model: '8100',
      code: 'EV-101',
      description: 'Occlusion alarm with no kink. Prior repair WO-27016 recalibrated pressure sensor, but failed again.',
      highlight: 'Sensor Drift · Calibration Did Not Hold',
      caseData: {
        model: '8100',
        firmware: '9.15.2-sim',
        errorCode: 'EV-101',
        reportedProblem: 'Occlusion alarm with no kink',
        assetId: 'PM-1035',
        facility: 'Facility-Central',
        technicianNotes: 'Pressure calibration performed 2 months ago; alarm returned on floor',
      },
    },
    {
      id: 'triage-vague',
      title: 'Vague Nursing Intake (No Error Code)',
      model: '8100',
      code: 'NONE',
      description: 'Pump not working, pulled from room. No error code or specific symptom provided.',
      highlight: 'Rapid Physical Intake Checklist (<10 min)',
      isTriage: true,
      caseData: {
        model: '8100',
        firmware: '9.15.2-sim',
        errorCode: 'NONE',
        reportedProblem: 'Pump not working, pulled from room',
        assetId: 'not provided',
        facility: 'not provided',
      },
    },
    {
      id: 'fw-anomaly-ev140',
      title: 'Firmware 9.12.1-sim: EV-140 Channel Error',
      model: '8100',
      code: 'EV-140',
      description: 'Module not recognized by PC Unit. Any module on firmware 9.12.1-sim triggers firmware anomaly layer.',
      highlight: 'Firmware Update Overrides Hardware Replacement',
      caseData: {
        model: '8100',
        firmware: '9.12.1-sim',
        errorCode: 'EV-140',
        reportedProblem: 'Module not recognized by PC Unit',
        assetId: 'PM-1001',
        facility: 'Facility-North',
        technicianNotes: 'Inter-unit interface connector pins clean; module fails recognition on PC Unit',
      },
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Hero: Calm, Minimal, uncluttered */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-2xs font-bold uppercase tracking-wider text-emerald-700 font-mono">
                Biomedical Workstation
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-2xs text-slate-500 font-mono">BD Alaris Compatible Architecture</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Fault Finder
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl mt-1">
              Evidence-grounded diagnostic intelligence, historical repair analytics, and integrated OEM service manual routing for infusion pump maintenance.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              onClick={() => onNavigateTab('prd')}
              className="px-3.5 py-2 text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg shadow-2xs transition-colors flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              <span>Executive PRD</span>
            </button>
            <button
              onClick={() => onNavigateTab('diagnostics')}
              className="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>New Intake</span>
            </button>
          </div>
        </div>

        {/* Quiet Ground-Truth Metrics Line (Anti-Slop: No candy pills) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-slate-500 font-mono pt-1">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <strong className="text-slate-700">160</strong> Registered Modules (Model 8100)
          </span>
          <span className="text-slate-300">/</span>
          <span>
            <strong className="text-slate-700">189</strong> Fleet Work Orders
          </span>
          <span className="text-slate-300">/</span>
          <span>
            <strong className="text-slate-700">11</strong> Catalog Parts
          </span>
          <span className="text-slate-300">/</span>
          <span>
            <strong className="text-slate-700">679</strong> PVT Test Records
          </span>
        </div>
      </div>

      {/* 4 Primary Workflows — Large, Tactile, High-Contrast Launchpads */}
      <div>
        <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-1.5">
          <span>Primary Workflows</span>
          <span className="text-2xs font-normal text-slate-500 font-sans">(Select an action to launch)</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Tile 1: Diagnostic Engine */}
          <button
            onClick={() => onNavigateTab('diagnostics')}
            className="group p-5 bg-white hover:bg-slate-50/80 rounded-xl border border-slate-200 hover:border-slate-300 shadow-2xs hover:shadow-xs text-left transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 group-hover:scale-105 transition-transform">
                  <Wrench className="w-5 h-5" />
                </div>
                <span className="text-2xs font-mono font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Dual-Layer Engine
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                Diagnostic Engine
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Step-by-step troubleshooting, root-cause probability rankings, firmware-adjusted defect layers, cost savings, and cause-specific repair steps.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-700">
              <span>Launch Diagnostic Intake</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Tile 2: Triage Desk */}
          <button
            onClick={() => onNavigateTab('triage')}
            className="group p-5 bg-white hover:bg-slate-50/80 rounded-xl border border-slate-200 hover:border-slate-300 shadow-2xs hover:shadow-xs text-left transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 group-hover:scale-105 transition-transform">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <span className="text-2xs font-mono font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  &lt;10 Min Intake
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                Triage Desk
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Fast physical checklist protocol, statistical failure distributions for un-coded pumps, and nursing unit investigation questions for vague intakes.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-amber-700">
              <span>Begin Rapid Triage</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Tile 3: OEM Service Manual */}
          <button
            onClick={() => onNavigateTab('guide')}
            className="group p-5 bg-white hover:bg-slate-50/80 rounded-xl border border-slate-200 hover:border-slate-300 shadow-2xs hover:shadow-xs text-left transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 group-hover:scale-105 transition-transform">
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="text-2xs font-mono font-medium text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                  OEM-SM-ALX-REV-D
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-sky-700 transition-colors">
                OEM Technical Service Manual
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Section 1–8 procedures, Torx torque specifications, PVT calibration protocols, and 4 interactive vector exploded diagrams with clickable pins.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-sky-700">
              <span>Browse Manual & Diagrams</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Tile 4: BMET Consult Console */}
          <button
            onClick={() => onNavigateTab('chat')}
            className="group p-5 bg-white hover:bg-slate-50/80 rounded-xl border border-slate-200 hover:border-slate-300 shadow-2xs hover:shadow-xs text-left transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-700 group-hover:scale-105 transition-transform">
                  <Zap className="w-5 h-5" />
                </div>
                <span className="text-2xs font-mono font-medium text-purple-800 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                  AI Technical Spec
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                BMET Consultation Console
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Ask freeform questions on flow rate tolerances, occlusion thresholds, battery runtimes, and torque matrices with one-click manual jumps.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-purple-700">
              <span>Open Consult Workbench</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        </div>
      </div>

      {/* Secondary Workspaces — Clean, Simple, Easy-Click Row */}
      <div>
        <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
          Supporting Datasets & Records
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => onNavigateTab('assets')}
            className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-left transition-colors shadow-2xs flex items-center gap-3"
          >
            <Database className="w-4 h-4 text-slate-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">Asset Registry</div>
              <div className="text-3xs text-slate-500 font-mono">160 Modules Loaded</div>
            </div>
          </button>

          <button
            onClick={() => onNavigateTab('parts')}
            className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-left transition-colors shadow-2xs flex items-center gap-3"
          >
            <Package className="w-4 h-4 text-slate-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">Parts & Inventory</div>
              <div className="text-3xs text-slate-500 font-mono">11 Catalog Items</div>
            </div>
          </button>

          <button
            onClick={() => onNavigateTab('history')}
            className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-left transition-colors shadow-2xs flex items-center gap-3"
          >
            <Clock className="w-4 h-4 text-slate-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">Work Orders</div>
              <div className="text-3xs text-slate-500 font-mono">189 Fleet Records</div>
            </div>
          </button>

          <button
            onClick={() => onNavigateTab('prd')}
            className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-left transition-colors shadow-2xs flex items-center gap-3"
          >
            <Briefcase className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">Executive PRD</div>
              <div className="text-3xs text-slate-500 font-mono">Business Strategy</div>
            </div>
          </button>
        </div>
      </div>

      {/* Quick One-Click Case Scenarios (Effortless 1-click test flow) */}
      <div className="p-5 bg-slate-100/80 rounded-xl border border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-600" />
            <span>One-Click Test Case Scenarios</span>
          </h2>
          <span className="text-2xs text-slate-500 font-sans">
            Click any card to pre-populate and execute a live diagnostic case
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickScenarios.map((sc) => (
            <button
              key={sc.id}
              onClick={() => {
                if (sc.isTriage && onSwitchToTriageWithCase) {
                  onSwitchToTriageWithCase(sc.caseData);
                } else {
                  onSelectCasePreset(sc.caseData);
                }
              }}
              className="p-3 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg text-left transition-all shadow-2xs group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-2xs font-mono text-slate-500 mb-1">
                  <span className="font-bold text-slate-900">{sc.model}</span>
                  <span className="bg-slate-100 px-1.5 py-0.2 rounded text-slate-700 font-semibold">
                    {sc.code}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  {sc.title}
                </div>
                <p className="text-3xs text-slate-600 mt-1 line-clamp-2">
                  {sc.description}
                </p>
              </div>

              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-3xs font-medium text-emerald-800">
                <span className="truncate max-w-[180px]">{sc.highlight}</span>
                <span className="font-bold group-hover:translate-x-0.5 transition-transform">→</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
