import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clipboard,
  Cpu,
  ExternalLink,
  FileText,
  Filter,
  Flame,
  HelpCircle,
  Info,
  Layers,
  Package,
  RotateCcw,
  Search,
  ShieldAlert,
  Sliders,
  Sparkles,
  RefreshCw,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  assets,
  checkIntakeConflict,
  errorCodes,
  getAssetById,
  isHistoricalRootCause,
  runDiagnosis,
} from '../services/diagnosticEngine.ts';
import {
  findDiagramForPart,
  findSectionForPart,
} from '../data/oemServiceManual.ts';
import {
  DeviceModel,
  DiagnosticCaseInput,
  DiagnosticReport,
  RootCauseRanking,
  TriageReport,
} from '../types/index.ts';

interface DiagnosticViewProps {
  onSwitchToTriage: (triageData: TriageReport) => void;
  presetCase?: DiagnosticCaseInput | null;
  onClearPreset?: () => void;
  onOpenServiceManual?: (target: { sectionId?: string; diagramId?: string; page?: number }) => void;
}

export const DiagnosticView: React.FC<DiagnosticViewProps> = ({
  onSwitchToTriage,
  presetCase,
  onClearPreset,
  onOpenServiceManual,
}) => {
  // Form State - Firmware and facility default to "not provided" unless an Asset ID is selected.
  // Never pre-fill a firmware version.
  const [model, setModel] = useState<DeviceModel>('LVP-X1');
  const [firmware, setFirmware] = useState<string>('not provided');
  const [errorCode, setErrorCode] = useState<string>('E-102');
  const [reportedProblem, setReportedProblem] = useState<string>('Occlusion alarm with no kink');
  const [assetId, setAssetId] = useState<string>('not provided');
  const [facility, setFacility] = useState<string>('not provided');
  const [technicianNotes, setTechnicianNotes] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [reportViewTab, setReportViewTab] = useState<'all' | 'likelihood' | 'repair' | 'manual' | 'pvt'>('all');
  const [showPresets, setShowPresets] = useState<boolean>(false);

  // Asset Autocomplete State
  const [assetSearch, setAssetSearch] = useState<string>('');
  const [isAssetDropdownOpen, setIsAssetDropdownOpen] = useState<boolean>(false);
  const assetDropdownRef = useRef<HTMLDivElement>(null);

  // Close autocomplete on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (assetDropdownRef.current && !assetDropdownRef.current.contains(e.target as Node)) {
        setIsAssetDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync search input text and asset metadata when assetId changes
  useEffect(() => {
    if (assetId === 'not provided') {
      setAssetSearch('');
    } else {
      setAssetSearch(assetId);
      const found = getAssetById(assetId);
      if (found) {
        if (firmware === 'not provided') {
          setFirmware(found.firmware_version);
        }
        if (facility === 'not provided') {
          setFacility(found.facility);
        }
      }
    }
  }, [assetId]);

  // Diagnostic Report Result
  const [report, setReport] = useState<DiagnosticReport | null>(null);
  const [geminiRankings, setGeminiRankings] = useState<RootCauseRanking[] | null>(null);
  const [isGeminiLoading, setIsGeminiLoading] = useState<boolean>(false);

  // Auto-run diagnosis on change
  useEffect(() => {
    executeDiagnosis();
  }, [model, firmware, errorCode, reportedProblem, assetId, facility, technicianNotes]);

  // Load preset if provided
  useEffect(() => {
    if (presetCase) {
      setModel(presetCase.model);
      setErrorCode(presetCase.errorCode || 'NONE');
      setReportedProblem(presetCase.reportedProblem || '');
      const aId = presetCase.assetId || 'not provided';
      setAssetId(aId);
      setAssetSearch(aId === 'not provided' ? '' : aId);
      if (aId !== 'not provided') {
        const found = getAssetById(aId);
        if (found) {
          setFirmware(found.firmware_version);
          setFacility(found.facility);
        } else {
          setFirmware(presetCase.firmware || 'not provided');
          setFacility(presetCase.facility || 'not provided');
        }
      } else {
        setFirmware('not provided');
        setFacility('not provided');
      }
      if (presetCase.technicianNotes) setTechnicianNotes(presetCase.technicianNotes);
      if (onClearPreset) onClearPreset();
    }
  }, [presetCase]);

  // When Asset ID changes, auto-populate known asset metadata if available
  const handleAssetChange = (selectedId: string) => {
    const cleanId = (selectedId || '').trim();
    if (!cleanId || cleanId === 'not provided') {
      setAssetId('not provided');
      setAssetSearch('');
      setFirmware('not provided');
      setFacility('not provided');
      return;
    }
    setAssetId(cleanId);
    const found = getAssetById(cleanId);
    if (found) {
      setModel(found.device_model);
      setFirmware(found.firmware_version);
      setFacility(found.facility);
    } else {
      // If an ID is not found, set firmware/facility to "not provided"
      setFirmware('not provided');
      setFacility('not provided');
    }
  };

  // Filter 210 assets dynamically based on user search query (case-insensitive)
  const filteredAssets = useMemo(() => {
    const q = assetSearch.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (a) =>
        a.asset_id.toLowerCase().includes(q) ||
        a.serial_number.toLowerCase().includes(q) ||
        a.facility.toLowerCase().includes(q) ||
        a.firmware_version.toLowerCase().includes(q)
    );
  }, [assetSearch]);

  const matchingLvp = useMemo(
    () => filteredAssets.filter((a) => a.device_model === 'LVP-X1'),
    [filteredAssets]
  );
  const matchingSyr = useMemo(
    () => filteredAssets.filter((a) => a.device_model === 'SYR-X1'),
    [filteredAssets]
  );

  const selectedAssetData = assetId !== 'not provided' ? getAssetById(assetId) : undefined;
  const isAssetNotFound = Boolean(
    assetSearch.trim() &&
    assetSearch.trim().toLowerCase() !== 'not provided' &&
    !getAssetById(assetSearch.trim())
  );

  const fetchGeminiRerank = async (currentReport: DiagnosticReport) => {
    if (!currentReport.escalation.triggered || !currentReport.assetId || currentReport.assetId === 'not provided') {
      setGeminiRankings(null);
      return;
    }
    setIsGeminiLoading(true);
    try {
      const res = await fetch('/api/rerank-escalation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assetId: currentReport.assetId,
          model: currentReport.model,
          errorCode: currentReport.errorCode,
          reportedProblem: currentReport.reportedProblem,
          subsystem: currentReport.escalation.subsystem,
          count12m: currentReport.escalation.repair_count_12m,
          lifetimeCount: currentReport.escalation.lifetime_repair_count,
          assetWorkOrders: currentReport.escalation.repairs,
          fleetRankings: currentReport.rankings,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.rankings && Array.isArray(data.rankings) && data.rankings.length > 0) {
          setGeminiRankings(data.rankings);
        }
      }
    } catch (err) {
      console.warn('Gemini re-ranking fetch failed; using local asset-adjusted ranking:', err);
    } finally {
      setIsGeminiLoading(false);
    }
  };

  const executeDiagnosis = () => {
    const input: DiagnosticCaseInput = {
      model,
      firmware,
      errorCode,
      reportedProblem,
      assetId,
      facility,
      technicianNotes,
    };

    const result = runDiagnosis(input);

    if (result.isTriageMode) {
      onSwitchToTriage(result as TriageReport);
    } else {
      const diagReport = result as DiagnosticReport;
      setReport(diagReport);
      if (diagReport.escalation.triggered && diagReport.assetId && diagReport.assetId !== 'not provided') {
        fetchGeminiRerank(diagReport);
      } else {
        setGeminiRankings(null);
      }
    }
  };

  const handleCopyReport = () => {
    if (!report) return;
    const text = generateTextReport(report);
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generateTextReport = (r: DiagnosticReport): string => {
    let out = `FAULT FINDER BMET DIAGNOSTIC REPORT\n`;
    out += `=====================================\n`;
    out += `${r.caseRestatement}\n\n`;

    if (r.intakeConflict?.hasConflict) {
      out += `*** INTAKE WARNING: ${r.intakeConflict.message} ***\n\n`;
    }

    if (r.escalation.triggered) {
      out += `*** ESCALATION ALERT (REVIEWS REQUIRED) ***\n`;
      out += `Escalation Badge: ${r.escalation.badge_text}\n`;
      out += `Asset ${r.escalation.asset_id} has ${r.escalation.repair_count_12m} repairs on the ${r.escalation.subsystem} subsystem in the last 12 months (${r.escalation.lifetime_repair_count} lifetime).\n`;
      out += `Mandate: Override routine repair. Verify and document for root-cause review / clinical replacement.\n\n`;

      const activeRankings = geminiRankings || r.assetAdjustedRankings || [];
      if (activeRankings.length > 0) {
        out += `1. ASSET-ADJUSTED RANKING:\n`;
        activeRankings.forEach((rc) => {
          const aiTag = !isHistoricalRootCause(rc.root_cause)
            ? ' [AI hypothesis — not a historical root-cause category]'
            : '';
          out += `   #${rc.rank}: ${rc.root_cause}${aiTag} — ${rc.likelihood_percent}%\n`;
          if (rc.adjustment_rationale) out += `          Rationale: ${rc.adjustment_rationale}\n`;
        });
        out += `\n`;
      }
      out += `2. FLEET BASELINE:\n`;
      r.rankings.forEach((rc) => {
        const aiTag = !isHistoricalRootCause(rc.root_cause)
          ? ' [AI hypothesis — not a historical root-cause category]'
          : '';
        out += `   #${rc.rank}: ${rc.root_cause}${aiTag} — ${rc.likelihood_percent}% (${rc.count} work orders)\n`;
      });
      out += `\n`;
    } else if (r.firmwareAdjusted) {
      out += `1. FIRMWARE-ADJUSTED RANKING (v${r.firmwareAdjusted.firmware}, n=${r.firmwareAdjusted.count}):\n`;
      r.firmwareAdjusted.rankings.forEach((rc) => {
        const aiTag = !isHistoricalRootCause(rc.root_cause)
          ? ' [AI hypothesis — not a historical root-cause category]'
          : '';
        out += `   #${rc.rank}: ${rc.root_cause}${aiTag} — ${rc.likelihood_percent}% (${rc.count} work orders)\n`;
      });
      out += `\n`;
      out += `2. FLEET BASELINE:\n`;
      r.rankings.forEach((rc) => {
        const aiTag = !isHistoricalRootCause(rc.root_cause)
          ? ' [AI hypothesis — not a historical root-cause category]'
          : '';
        out += `   #${rc.rank}: ${rc.root_cause}${aiTag} — ${rc.likelihood_percent}% (${rc.count} work orders)\n`;
      });
      out += `\n`;
    } else {
      out += `1. ROOT CAUSE LIKELIHOOD RANKING (Fleet Baseline):\n`;
      r.rankings.forEach((rc) => {
        const aiTag = !isHistoricalRootCause(rc.root_cause)
          ? ' [AI hypothesis — not a historical root-cause category]'
          : '';
        out += `   #${rc.rank}: ${rc.root_cause}${aiTag} — ${rc.likelihood_percent}% (${rc.count} work orders)`;
        if (rc.adjusted) out += ` [Adjusted: ${rc.adjustment_rationale}]`;
        out += `\n`;
      });
      out += `\n`;
    }

    if (r.potentialSavings) {
      out += `POTENTIAL SAVINGS: ${r.potentialSavings.message}\n\n`;
    }

    out += `DIAGNOSTIC TEST SEQUENCE (Quickest/Cheapest to Invasive):\n`;
    r.diagnosticSteps.forEach((s) => {
      out += `   Step ${s.step_number} [${s.cost_tier} / ${s.invasive_tier}]: ${s.title}\n`;
      out += `          ${s.instruction}\n`;
      if (s.threshold_spec) out += `          Spec: ${s.threshold_spec}\n`;
    });
    out += `\n`;

    out += `ACTION PLAN (${r.topCauseActionPlan.root_cause}):\n`;
    if (r.topCauseActionPlan.isEscalationPlan) {
      out += `   Verify and document for escalation:\n`;
    } else {
      out += `   Repair steps:\n`;
    }
    r.topCauseActionPlan.repair_steps.forEach((step, idx) => {
      out += `     ${idx + 1}. ${step}\n`;
    });

    if (r.topCauseActionPlan.isEscalationPlan) {
      out += `   If review approves repair:\n`;
    } else {
      out += `   Required Replacement Parts:\n`;
    }
    if (r.topCauseActionPlan.parts.length > 0) {
      r.topCauseActionPlan.parts.forEach((p) => {
        out += `     - Part #${p.part_number}: ${p.description} ($${p.unit_cost_usd.toFixed(2)}, In Stock: ${p.in_stock_qty}, Lead Time: ${p.lead_time_days} days)\n`;
      });
    } else {
      out += `     No hardware parts required ($0.00)\n`;
      if (r.topCauseActionPlan.nextPartIfFails) {
        const np = r.topCauseActionPlan.nextPartIfFails;
        out += `     If this fails, next part: Part #${np.part_number} (${np.description}) - $${np.unit_cost_usd.toFixed(2)}, In Stock: ${np.in_stock_qty}, Lead Time: ${np.lead_time_days} days\n`;
      }
    }

    if (r.topCauseActionPlan.required_calibrations.length > 0) {
      out += `   Calibrations Required: ${r.topCauseActionPlan.required_calibrations.join(', ')}\n`;
    }
    out += `   Post-Repair Tests: ${r.topCauseActionPlan.post_repair_tests.join('; ')}\n\n`;

    if (r.misdiagnosisTraps.length > 0) {
      out += `4. KNOWN MISDIAGNOSIS TRAPS (From Historical Work Orders):\n`;
      r.misdiagnosisTraps.forEach((t) => {
        out += `   - Trap: ${t.trap_name}\n`;
        if (t.failed_action_summary) {
          out += `     Come-back Evidence: ${t.failed_action_summary}\n`;
        }
        out += `     Issue: ${t.description}\n`;
        out += `     Prevention: ${t.prevention_rule}\n`;
      });
      out += `\n`;
    }

    if (r.firmwareAdvisories.length > 0) {
      out += `5. FIRMWARE ADVISORIES:\n`;
      r.firmwareAdvisories.forEach((f) => {
        out += `   - ${f}\n`;
      });
      out += `\n`;
    }

    if (r.oemManual) {
      out += `6. OEM TECH SERVICE MANUAL CITATION (${r.oemManual.document_id}):\n`;
      out += `   Primary Troubleshooting: ${r.oemManual.primary_section.section_number} - ${r.oemManual.primary_section.title} (${r.oemManual.primary_section.page_range})\n`;
      if (r.oemManual.disassembly_procedure) {
        out += `   Disassembly & Replacement: ${r.oemManual.disassembly_procedure.section_number} - ${r.oemManual.disassembly_procedure.title} (${r.oemManual.disassembly_procedure.page_range})\n`;
        if (r.oemManual.disassembly_procedure.torque_specs) {
          out += `   Fastener Torque Specs: ${r.oemManual.disassembly_procedure.torque_specs}\n`;
        }
      }
      if (r.oemManual.applicable_diagram) {
        out += `   Exploded Diagram Callout: ${r.oemManual.applicable_diagram.figure} (p. ${r.oemManual.applicable_diagram.page}) - ${r.oemManual.applicable_diagram.callout_label}\n`;
      }
      if (r.oemManual.verification_protocol) {
        out += `   PVT Verification Protocol: ${r.oemManual.verification_protocol.section_number} - ${r.oemManual.verification_protocol.test_name} (${r.oemManual.verification_protocol.page_range}) [Spec: ${r.oemManual.verification_protocol.spec_tolerance}]\n`;
      }
      out += `\n`;
    }

    out += `SAFETY RULES:\n`;
    r.safetyRules.forEach((s) => {
      out += ` - ${s}\n`;
    });

    return out;
  };

  // Case Preset definitions
  const presets = [
    {
      label: 'LV-1010 (Auto-fill Test)',
      model: 'LVP-X1' as DeviceModel,
      firmware: '4.0',
      errorCode: 'E-102',
      reportedProblem: 'Occlusion alarm during infusion',
      assetId: 'LV-1010',
      facility: 'Facility-North',
      notes: 'Verifies auto-filling firmware v4.0 and Facility-North for asset LV-1010.',
    },
    {
      label: 'E-102 Occlusion (LVP)',
      model: 'LVP-X1' as DeviceModel,
      firmware: '4.0',
      errorCode: 'E-102',
      reportedProblem: 'Occlusion alarm with no kink',
      assetId: 'LV-1002',
      facility: 'Facility-Central',
      notes: 'Alarm sounds when pump is running at 125 mL/hr with open IV tubing.',
    },
    {
      label: 'E-401 Plunger (SYR)',
      model: 'SYR-X1' as DeviceModel,
      firmware: '3.4',
      errorCode: 'E-401',
      reportedProblem: 'Plunger alarm',
      assetId: 'SY-2033',
      facility: 'Facility-Central',
      notes: 'Plunger not recognized on syringe engagement. Check for dried medication first.',
    },
    {
      label: 'FW 3.2 Bug (LVP)',
      model: 'LVP-X1' as DeviceModel,
      firmware: '3.2',
      errorCode: 'E-601',
      reportedProblem: 'Intermittent EMR connection',
      assetId: 'LV-1028',
      facility: 'Facility-Central',
      notes: 'Drops off Wi-Fi network every 2 hours. Requires v4.0 update.',
    },
    {
      label: 'Escalation Alert: SY-2068',
      model: 'SYR-X1' as DeviceModel,
      firmware: '3.4',
      errorCode: 'E-402',
      reportedProblem: 'Syringe size error',
      assetId: 'SY-2068',
      facility: 'Facility-South',
      notes: 'Unit has 10 prior syringe detection repairs. Escalation must trigger.',
    },
    {
      label: 'Escalation Alert: LV-1054',
      model: 'LVP-X1' as DeviceModel,
      firmware: '4.0',
      errorCode: 'E-102',
      reportedProblem: 'Door open alarm and occlusion',
      assetId: 'LV-1054',
      facility: 'Facility-North',
      notes: 'Repeated door and occlusion failures. Subsystem repair limit exceeded.',
    },
    {
      label: 'Adjusted: Door Latch',
      model: 'LVP-X1' as DeviceModel,
      firmware: '3.4',
      errorCode: 'E-102',
      reportedProblem: 'Occlusion alarm, door won\'t stay closed',
      assetId: 'LV-1014',
      facility: 'Facility-Central',
      notes: 'Wording mentions loose door, adjusting latch assembly to #1 ranking.',
    },
    {
      label: 'Vague Triage: "broken"',
      model: 'LVP-X1' as DeviceModel,
      firmware: '3.4',
      errorCode: 'NONE',
      reportedProblem: 'broken pls fix',
      assetId: 'LV-1130',
      facility: 'Facility-North',
      notes: 'Triggers Triage Mode with 5-step checklist and unit intake questions.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Top Section Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          BMET Diagnostic Engine
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Evidence-grounded troubleshooting for LVP-X1 & SYR-X1 infusion pumps · Fleet repair analytics & escalation governance
        </p>
      </div>

      {/* Minimal Collapsible Presets Bar */}
      <div className="mb-5 flex items-center justify-between bg-white px-4 py-2.5 rounded-lg border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-amber-600" />
          <span className="text-xs font-semibold text-slate-800">Quick Case Presets</span>
          <span className="text-2xs text-slate-500 hidden sm:inline">
            · Pre-populate test inputs for Occlusion, FW 3.2 Bug, Syringe Plunger, or Escalation
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowPresets(!showPresets)}
          className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded transition-colors"
        >
          <span>{showPresets ? 'Hide Presets' : 'Show Presets (6)'}</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showPresets ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {showPresets && (
        <div className="mb-5 p-3.5 bg-slate-100/90 rounded-lg border border-slate-200 space-y-2">
          <div className="text-2xs font-semibold text-slate-600 uppercase tracking-wider">
            Click to auto-populate bench parameters:
          </div>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                key={preset.label}
                onClick={() => {
                  setModel(preset.model);
                  setErrorCode(preset.errorCode);
                  setReportedProblem(preset.reportedProblem);
                  setAssetId(preset.assetId);
                  const found = getAssetById(preset.assetId);
                  if (found) {
                    setFirmware(found.firmware_version);
                    setFacility(found.facility);
                  } else {
                    setFirmware('not provided');
                    setFacility('not provided');
                  }
                  setTechnicianNotes(preset.notes);
                }}
                className="px-2.5 py-1 text-xs font-medium bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-300 rounded shadow-xs transition-colors whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Intake Input Form (4 cols on lg) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" />
              <span>Intake Parameters</span>
            </h2>
            <button
              onClick={() => {
                setAssetId('not provided');
                setFirmware('not provided');
                setFacility('not provided');
                setReportedProblem('');
                setTechnicianNotes('');
                setErrorCode('NONE');
              }}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          {/* Device Model Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Device Model <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setModel('LVP-X1')}
                className={`py-2 px-3 text-xs font-semibold rounded border transition-colors ${
                  model === 'LVP-X1'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                LVP-X1 (Large-Volume)
              </button>
              <button
                type="button"
                onClick={() => setModel('SYR-X1')}
                className={`py-2 px-3 text-xs font-semibold rounded border transition-colors ${
                  model === 'SYR-X1'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                SYR-X1 (Syringe Pump)
              </button>
            </div>
          </div>

          {/* Error Code Dropdown */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Error Code Displayed
              </label>
              <span className="text-xs text-slate-500">
                {errorCodes.find((e) => e.error_code === errorCode)?.name || 'Custom'}
              </span>
            </div>
            <select
              value={errorCode}
              onChange={(e) => setErrorCode(e.target.value)}
              className="w-full text-xs font-mono bg-white border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
            >
              <option value="NONE">NONE — No error code displayed</option>
              {errorCodes
                .filter((e) => e.error_code !== 'NONE')
                .map((e) => (
                  <option key={e.error_code} value={e.error_code}>
                    {e.error_code} · {e.name} ({e.device_model})
                  </option>
                ))}
              <option value="not provided">not provided</option>
            </select>
            <p className="text-2xs text-slate-500 mt-1">
              {errorCodes.find((e) => e.error_code === errorCode)?.meaning}
            </p>
          </div>

          {/* Asset ID Lookup - Searchable Autocomplete (All 210 Assets) */}
          <div className="relative" ref={assetDropdownRef}>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Asset ID / Serial
              </label>
              {selectedAssetData && (
                <span className="text-2xs text-emerald-700 font-mono font-medium">
                  SN: {selectedAssetData.serial_number}
                </span>
              )}
            </div>

            <div className="relative">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={assetSearch}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAssetSearch(val);
                    setIsAssetDropdownOpen(true);
                    handleAssetChange(val);
                  }}
                  onFocus={() => setIsAssetDropdownOpen(true)}
                  placeholder='Search asset (e.g. "LV-10", "SY-20")...'
                  className={`w-full text-xs font-mono bg-white border ${
                    isAssetNotFound
                      ? 'border-red-400 focus:outline-red-500'
                      : 'border-slate-300 focus:outline-emerald-500'
                  } rounded-md pl-8 pr-8 py-2 text-slate-900 uppercase placeholder:normal-case placeholder:font-sans`}
                />
                {assetSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      handleAssetChange('not provided');
                      setIsAssetDropdownOpen(false);
                    }}
                    title="Clear Asset ID"
                    className="absolute right-2 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Autocomplete Dropdown Popover */}
              {isAssetDropdownOpen && (
                <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-300 rounded-md shadow-xl max-h-64 overflow-y-auto text-xs divide-y divide-slate-100">
                  <div className="p-1.5 bg-slate-50 border-b border-slate-200 text-2xs text-slate-500 flex items-center justify-between">
                    <span>
                      {filteredAssets.length} of {assets.length} assets matching
                    </span>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleAssetChange('not provided');
                        setIsAssetDropdownOpen(false);
                      }}
                      className="text-slate-600 hover:text-slate-900 font-medium underline"
                    >
                      Clear (Anonymous)
                    </button>
                  </div>

                  {filteredAssets.length === 0 ? (
                    <div className="p-3 text-center text-xs text-red-600 font-semibold flex items-center justify-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                      <span>Asset not found</span>
                    </div>
                  ) : (
                    <>
                      {/* LVP-X1 Fleet Group */}
                      {matchingLvp.length > 0 && (
                        <div>
                          <div className="px-2.5 py-1 bg-slate-100/95 text-2xs font-bold text-slate-700 uppercase tracking-wider sticky top-0 flex items-center justify-between border-b border-slate-200">
                            <span>LVP-X1 Fleet</span>
                            <span className="font-mono text-slate-500 font-normal">
                              {matchingLvp.length}
                            </span>
                          </div>
                          <div className="divide-y divide-slate-50">
                            {matchingLvp.map((a) => (
                              <button
                                key={a.asset_id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setAssetId(a.asset_id);
                                  setAssetSearch(a.asset_id);
                                  setModel(a.device_model);
                                  setFirmware(a.firmware_version);
                                  setFacility(a.facility);
                                  setIsAssetDropdownOpen(false);
                                }}
                                onClick={() => {
                                  setAssetId(a.asset_id);
                                  setAssetSearch(a.asset_id);
                                  setModel(a.device_model);
                                  setFirmware(a.firmware_version);
                                  setFacility(a.facility);
                                  setIsAssetDropdownOpen(false);
                                }}
                                className={`w-full text-left px-2.5 py-1.5 hover:bg-emerald-50 flex items-center justify-between transition-colors ${
                                  assetId === a.asset_id
                                    ? 'bg-emerald-50/80 font-semibold text-emerald-950'
                                    : 'text-slate-800'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-slate-900">
                                    {a.asset_id}
                                  </span>
                                  <span className="text-slate-600 font-sans text-2xs">
                                    {a.facility}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-2xs font-mono text-slate-500">
                                  <span>FW {a.firmware_version}</span>
                                  <span className="text-slate-400">SN: {a.serial_number}</span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* SYR-X1 Fleet Group */}
                      {matchingSyr.length > 0 && (
                        <div>
                          <div className="px-2.5 py-1 bg-slate-100/95 text-2xs font-bold text-slate-700 uppercase tracking-wider sticky top-0 flex items-center justify-between border-b border-slate-200">
                            <span>SYR-X1 Fleet</span>
                            <span className="font-mono text-slate-500 font-normal">
                              {matchingSyr.length}
                            </span>
                          </div>
                          <div className="divide-y divide-slate-50">
                            {matchingSyr.map((a) => (
                              <button
                                key={a.asset_id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setAssetId(a.asset_id);
                                  setAssetSearch(a.asset_id);
                                  setModel(a.device_model);
                                  setFirmware(a.firmware_version);
                                  setFacility(a.facility);
                                  setIsAssetDropdownOpen(false);
                                }}
                                onClick={() => {
                                  setAssetId(a.asset_id);
                                  setAssetSearch(a.asset_id);
                                  setModel(a.device_model);
                                  setFirmware(a.firmware_version);
                                  setFacility(a.facility);
                                  setIsAssetDropdownOpen(false);
                                }}
                                className={`w-full text-left px-2.5 py-1.5 hover:bg-emerald-50 flex items-center justify-between transition-colors ${
                                  assetId === a.asset_id
                                    ? 'bg-emerald-50/80 font-semibold text-emerald-950'
                                    : 'text-slate-800'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-slate-900">
                                    {a.asset_id}
                                  </span>
                                  <span className="text-slate-600 font-sans text-2xs">
                                    {a.facility}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-2xs font-mono text-slate-500">
                                  <span>FW {a.firmware_version}</span>
                                  <span className="text-slate-400">SN: {a.serial_number}</span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Count and status line under the field */}
            <div className="flex items-center justify-between text-2xs mt-1">
              <span className="text-slate-500 font-medium">210 assets loaded.</span>
              {isAssetNotFound && (
                <span className="text-red-600 font-bold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  Asset not found
                </span>
              )}
              {!isAssetNotFound && selectedAssetData && (
                <span className="text-emerald-700 font-mono font-medium">
                  {selectedAssetData.facility} · FW {selectedAssetData.firmware_version}
                </span>
              )}
            </div>
          </div>

          {/* Firmware & Facility row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Firmware Version
              </label>
              <select
                value={firmware}
                onChange={(e) => setFirmware(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
              >
                <option value="3.2">v3.2 (Known wireless reconnect bug)</option>
                <option value="3.4">v3.4 (Standard clinical release)</option>
                <option value="4.0">v4.0 (Current stable release)</option>
                <option value="not provided">not provided</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Facility / Site
              </label>
              <select
                value={facility}
                onChange={(e) => setFacility(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
              >
                <option value="Facility-North">Facility-North</option>
                <option value="Facility-Central">Facility-Central</option>
                <option value="Facility-South">Facility-South</option>
                <option value="not provided">not provided</option>
              </select>
            </div>
          </div>

          {/* Reported Problem */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Reported Problem (Nurse / Floor Description) <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={reportedProblem}
              onChange={(e) => setReportedProblem(e.target.value)}
              placeholder="e.g. Occlusion alarm with no kink, door won't stay closed, plunger not detected..."
              className="w-full text-xs bg-white border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
            />
            <p className="text-2xs text-slate-500 mt-0.5">
              Note: Vague entries like "broken" or "not working" with code NONE trigger Triage Mode.
            </p>
          </div>

          {/* Technician Bench Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              BMET Bench Findings / Physical Observations
            </label>
            <input
              type="text"
              value={technicianNotes}
              onChange={(e) => setTechnicianNotes(e.target.value)}
              placeholder="e.g. Visual check shows latch pawl worn; zero offset 0.8 psi..."
              className="w-full text-xs bg-white border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
            />
          </div>

          {/* Intake Conflict Warning in Left Column (Requirement 7) */}
          {(report?.intakeConflict?.hasConflict || checkIntakeConflict(errorCode, reportedProblem, model).hasConflict) && (
            <div className="p-3 bg-amber-50 border border-amber-400 rounded-lg text-amber-950 font-bold text-xs flex items-center gap-2 shadow-xs">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Check intake: description and error code don't match</span>
            </div>
          )}
        </div>

        {/* Right Column: Diagnostic Output Report (7 cols on lg) */}
        <div className="lg:col-span-7 space-y-4">
          {report ? (
            <>
              {/* One-Line Case Restatement Header */}
              <div className="bg-slate-900 text-slate-200 p-3.5 rounded-lg border border-slate-800 shadow-xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-2xs uppercase tracking-wider font-mono text-emerald-400 font-semibold">
                    BMET Case Summary
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopyReport}
                      className="px-2 py-0.5 text-2xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 flex items-center gap-1 transition-colors"
                    >
                      <Clipboard className="w-3 h-3" />
                      <span>{copied ? 'Copied!' : 'Copy Report'}</span>
                    </button>
                  </div>
                </div>
                <div className="font-mono text-xs text-white leading-relaxed break-words bg-slate-950/60 p-2 rounded border border-slate-800">
                  {report.caseRestatement}
                </div>
              </div>

              {/* Segmented Report Navigation Tabs */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 overflow-x-auto text-xs">
                {[
                  { id: 'all', label: 'All Sections' },
                  { id: 'likelihood', label: 'Likelihood & Rankings' },
                  { id: 'repair', label: 'Repair Plan & Parts' },
                  { id: 'manual', label: 'OEM Service Manual' },
                  { id: 'pvt', label: 'Verification & Traps' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setReportViewTab(t.id as any)}
                    className={`px-3 py-1.5 font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                      reportViewTab === t.id
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/80'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* OEM TECHNICAL SERVICE MANUAL QUICK REFERENCE */}
              {(reportViewTab === 'all' || reportViewTab === 'manual') && report.oemManual && (
                <div className="bg-slate-900 text-white rounded-lg p-4 border border-slate-800 shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                          <span>OEM Tech Service Manual Reference</span>
                          <span className="font-mono text-emerald-400 font-normal">
                            ({report.oemManual.document_id})
                          </span>
                        </h3>
                        <p className="text-3xs text-slate-400 font-sans">
                          Synthetic BD Alaris Compatible Standard · Direct manual section, page, disassembly & diagram routing
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenServiceManual?.({
                          sectionId: report.oemManual?.primary_section.id,
                          page: report.oemManual?.primary_section.start_page,
                        })
                      }
                      className="px-2.5 py-1 text-2xs font-semibold bg-emerald-700 hover:bg-emerald-600 text-white rounded flex items-center gap-1.5 transition-colors self-start sm:self-auto shrink-0 shadow-xs"
                    >
                      <span>Open in Service Manual</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>

                  {/* 4 Reference Pillars */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {/* 1. Primary Troubleshooting Section */}
                    <div className="p-2.5 bg-slate-950/70 rounded border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between text-2xs text-slate-400 font-mono">
                        <span className="uppercase font-semibold text-emerald-400">1. Troubleshooting Guide:</span>
                        <span className="bg-slate-800 px-1.5 py-0.2 rounded text-slate-300">
                          {report.oemManual.primary_section.page_range}
                        </span>
                      </div>
                      <div className="font-bold text-white text-xs truncate">
                        {report.oemManual.primary_section.section_number}: {report.oemManual.primary_section.title}
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-3xs">
                        <span className="text-slate-400">Fault tree & decision criteria</span>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenServiceManual?.({
                              sectionId: report.oemManual?.primary_section.id,
                              page: report.oemManual?.primary_section.start_page,
                            })
                          }
                          className="text-emerald-400 hover:underline flex items-center gap-0.5 font-medium"
                        >
                          Jump to §{report.oemManual.primary_section.id} →
                        </button>
                      </div>
                    </div>

                    {/* 2. Disassembly & Component Replacement */}
                    {report.oemManual.disassembly_procedure ? (
                      <div className="p-2.5 bg-slate-950/70 rounded border border-slate-800 space-y-1">
                        <div className="flex items-center justify-between text-2xs text-slate-400 font-mono">
                          <span className="uppercase font-semibold text-sky-400">2. Disassembly Procedure:</span>
                          <span className="bg-slate-800 px-1.5 py-0.2 rounded text-slate-300">
                            {report.oemManual.disassembly_procedure.page_range}
                          </span>
                        </div>
                        <div className="font-bold text-white text-xs truncate">
                          {report.oemManual.disassembly_procedure.section_number}: {report.oemManual.disassembly_procedure.title}
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-3xs">
                          <span className="text-amber-400 truncate max-w-[170px]" title={report.oemManual.disassembly_procedure.torque_specs}>
                            🔧 {report.oemManual.disassembly_procedure.torque_specs || 'Torque per manual'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenServiceManual?.({
                                sectionId: report.oemManual?.disassembly_procedure?.id,
                                page: report.oemManual?.disassembly_procedure?.start_page,
                              })
                            }
                            className="text-sky-400 hover:underline flex items-center gap-0.5 font-medium shrink-0"
                          >
                            View Steps →
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-2.5 bg-slate-950/70 rounded border border-slate-800 space-y-1">
                        <div className="text-2xs text-slate-400 font-mono uppercase font-semibold text-sky-400">
                          2. Procedural Resolution:
                        </div>
                        <div className="text-slate-300 text-xs">No component teardown required for this defect.</div>
                      </div>
                    )}

                    {/* 3. Illustrated Parts Breakdown / Diagram Callout */}
                    {report.oemManual.applicable_diagram && (
                      <div className="p-2.5 bg-slate-950/70 rounded border border-slate-800 space-y-1">
                        <div className="flex items-center justify-between text-2xs text-slate-400 font-mono">
                          <span className="uppercase font-semibold text-amber-400">3. Exploded Diagram:</span>
                          <span className="bg-slate-800 px-1.5 py-0.2 rounded text-slate-300">
                            p. {report.oemManual.applicable_diagram.page}
                          </span>
                        </div>
                        <div className="font-bold text-white text-xs truncate">
                          {report.oemManual.applicable_diagram.figure}: {report.oemManual.applicable_diagram.title}
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-3xs">
                          <span className="text-amber-300 truncate max-w-[170px]" title={report.oemManual.applicable_diagram.callout_label}>
                            {report.oemManual.applicable_diagram.callout_label}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenServiceManual?.({
                                diagramId: report.oemManual?.applicable_diagram?.id,
                                page: report.oemManual?.applicable_diagram?.page,
                              })
                            }
                            className="text-amber-400 hover:underline flex items-center gap-0.5 font-medium shrink-0"
                          >
                            Diagram & Callouts →
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 4. PVT Verification Test Protocol */}
                    {report.oemManual.verification_protocol && (
                      <div className="p-2.5 bg-slate-950/70 rounded border border-slate-800 space-y-1">
                        <div className="flex items-center justify-between text-2xs text-slate-400 font-mono">
                          <span className="uppercase font-semibold text-purple-400">4. PVT Test Protocol:</span>
                          <span className="bg-slate-800 px-1.5 py-0.2 rounded text-slate-300">
                            {report.oemManual.verification_protocol.page_range}
                          </span>
                        </div>
                        <div className="font-bold text-white text-xs truncate">
                          {report.oemManual.verification_protocol.section_number}: {report.oemManual.verification_protocol.test_name}
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-3xs">
                          <span className="text-slate-300 truncate max-w-[170px]">
                            Tolerance: {report.oemManual.verification_protocol.spec_tolerance}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenServiceManual?.({
                                sectionId: report.oemManual?.verification_protocol?.section_number.replace('Section ', '').trim(),
                                page: report.oemManual?.verification_protocol?.start_page,
                              })
                            }
                            className="text-purple-400 hover:underline flex items-center gap-0.5 font-medium shrink-0"
                          >
                            View Protocol →
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Intake Conflict Warning Banner in Report (Requirement 7) */}
              {report.intakeConflict?.hasConflict && (
                <div className="p-3 bg-amber-50 border border-amber-400 rounded-lg text-amber-950 font-bold text-xs flex items-center gap-2 shadow-xs">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Check intake: description and error code don't match</span>
                </div>
              )}

              {/* ESCALATION ALERT BANNER (If Triggered) */}
              {report.escalation.triggered && (
                <div className="bg-red-950/50 border-2 border-red-600/80 rounded-lg p-4 text-red-100 shadow-sm">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-red-300 uppercase tracking-tight">
                          ESCALATION ALERT: Subsystem Repeat Failure Threshold Exceeded
                        </h3>
                        {/* Escalation badge: "X in last 12 months (Y lifetime)" */}
                        <span className="px-2.5 py-1 text-xs font-bold bg-red-600 text-white rounded font-mono shrink-0 shadow-xs">
                          ESCALATION: {report.escalation.badge_text}
                        </span>
                      </div>
                      <p className="text-xs text-red-200 leading-normal">
                        {report.escalation.rationale}
                      </p>
                      <div className="mt-2 p-2.5 bg-red-900/40 rounded border border-red-700/60 text-xs font-semibold text-white">
                        {report.escalation.recommended_action}
                      </div>

                      {/* Work order history for this asset */}
                      <div className="mt-3 pt-2 border-t border-red-800/60">
                        <span className="text-2xs font-mono uppercase tracking-wider text-red-300 block mb-1">
                          Prior Work Orders on this Asset ({report.escalation.repairs.length} records):
                        </span>
                        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                          {report.escalation.repairs.map((wo) => {
                            const isConfirmed = (wo.tech_findings || '').toLowerCase().includes('confirm');
                            const relation = isConfirmed ? 'confirms' : 'consistent with';
                            return (
                              <div
                                key={wo.work_order_id}
                                className="text-2xs font-mono bg-black/40 p-2 rounded text-red-200 border border-red-900/60 space-y-1"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-white">{wo.work_order_id}</span>
                                    <span className="text-slate-400">({wo.date_reported})</span>
                                    <span className="text-red-300 font-semibold">{wo.failed_component}</span>
                                  </div>
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-2xs font-semibold cursor-help border ${
                                      isConfirmed
                                        ? 'bg-emerald-950/90 text-emerald-300 border-emerald-600'
                                        : 'bg-slate-800 text-slate-300 border-slate-600'
                                    }`}
                                    title={`Exact Tech Finding: "${wo.tech_findings}"`}
                                  >
                                    {relation} {wo.root_cause || wo.failed_component}
                                  </span>
                                </div>
                                <div
                                  className="text-slate-300 flex items-start gap-1 cursor-help"
                                  title={`Exact Tech Finding: "${wo.tech_findings}"`}
                                >
                                  <span className="text-red-400/90 font-semibold shrink-0">Finding:</span>
                                  <span className="truncate italic">"{wo.tech_findings}"</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Firmware Bug Advisory (If LVP-X1 v3.2) */}
              {(reportViewTab === 'all' || reportViewTab === 'likelihood' || reportViewTab === 'repair') && report.firmwareAdvisories.length > 0 && (
                <div className="bg-amber-950/40 border border-amber-600/60 rounded-lg p-3 text-amber-200">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-1">
                      <div className="font-bold text-amber-300">Firmware Advisory Detected</div>
                      {report.firmwareAdvisories.map((adv, i) => (
                        <p key={i} className="text-amber-200/90 leading-relaxed">
                          {adv}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 1. ASSET-ADJUSTED RANKING (When Escalation Triggers, Above Fleet Baseline) */}
              {(reportViewTab === 'all' || reportViewTab === 'likelihood') && report.escalation.triggered && (geminiRankings || report.assetAdjustedRankings) && (
                <div className="bg-red-50/60 p-4 rounded-lg border-2 border-red-300 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-red-950 uppercase tracking-wider flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                        <span>Asset-adjusted ranking</span>
                      </h3>
                      {isGeminiLoading ? (
                        <span className="px-2 py-0.5 text-2xs bg-amber-100 text-amber-800 rounded font-semibold flex items-center gap-1 animate-pulse border border-amber-200">
                          <RefreshCw className="w-3 h-3 animate-spin text-amber-600" />
                          <span>Gemini re-ranking...</span>
                        </span>
                      ) : geminiRankings ? (
                        <span className="px-2 py-0.5 text-2xs bg-purple-100 text-purple-800 rounded font-semibold flex items-center gap-1 border border-purple-200">
                          <Sparkles className="w-3 h-3 text-purple-600" />
                          <span>Gemini AI Re-Ranked</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-2xs bg-red-100 text-red-800 rounded font-semibold">
                          Asset History Adjusted
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-2xs font-mono text-red-700 font-semibold">
                        Asset {report.assetId} · {report.escalation.badge_text}
                      </span>
                      <button
                        onClick={() => fetchGeminiRerank(report)}
                        disabled={isGeminiLoading}
                        title="Re-run Gemini AI asset history re-ranking"
                        className="px-2 py-0.5 text-2xs bg-white hover:bg-red-50 text-red-800 border border-red-300 rounded flex items-center gap-1 transition-colors"
                      >
                        <RefreshCw className={`w-3 h-3 ${isGeminiLoading ? 'animate-spin' : ''}`} />
                        <span>Re-rank</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {(geminiRankings || report.assetAdjustedRankings || []).map((rc) => (
                      <div key={rc.rank} className="p-2.5 bg-white rounded border border-red-200 text-xs">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-red-700 text-white flex items-center justify-center font-mono text-2xs font-bold shrink-0">
                              {rc.rank}
                            </span>
                            <span className="font-bold text-slate-900">{rc.root_cause}</span>
                            {!isHistoricalRootCause(rc.root_cause) && (
                              <span className="px-1.5 py-0.5 text-2xs font-semibold bg-amber-100 text-amber-900 rounded border border-amber-300">
                                AI hypothesis — not a historical root-cause category
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0 font-mono text-slate-700">
                            <span className="font-bold text-red-700">{rc.likelihood_percent}%</span>
                          </div>
                        </div>

                        {/* Percentage Bar */}
                        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              rc.rank === 1 ? 'bg-red-600' : 'bg-slate-400'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(5, rc.likelihood_percent))}%` }}
                          />
                        </div>

                        {rc.adjustment_rationale && (
                          <p className="text-2xs text-slate-700 font-medium mt-1.5 flex items-start gap-1">
                            <Info className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                            <span>{rc.adjustment_rationale}</span>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* FIRMWARE-ADJUSTED RANKING (Requirement 2: when firmware is known & subset has >=10 WOs with different top cause) */}
              {(reportViewTab === 'all' || reportViewTab === 'likelihood') && !report.escalation.triggered && report.firmwareAdjusted && (
                <div className="bg-sky-50/70 p-4 rounded-lg border-2 border-sky-300 shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-sky-950 uppercase tracking-wider flex items-center gap-1.5">
                        <Cpu className="w-4 h-4 text-sky-600 shrink-0" />
                        <span>Firmware-adjusted ranking (v{report.firmwareAdjusted.firmware}, n={report.firmwareAdjusted.count})</span>
                      </h3>
                      <p className="text-2xs text-sky-800 font-semibold mt-0.5">
                        Firmware {report.firmwareAdjusted.firmware} adjusted, n={report.firmwareAdjusted.count}:{' '}
                        {report.firmwareAdjusted.rankings
                          .map((r) => `${r.root_cause.replace(/Firmware .* wireless reconnect defect/, 'Firmware defect').replace(/Wireless module hardware failure/, 'Module').replace(/Expired or invalid network certificate/, 'Certificate')} ${r.likelihood_percent}%`)
                          .join(', ')}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 text-2xs bg-sky-200/90 text-sky-900 rounded font-semibold self-start sm:self-auto">
                      v{report.firmwareAdjusted.firmware} subset (≥10 WOs)
                    </span>
                  </div>

                  {/* Potential Savings Banner if applicable (Requirement 6) */}
                  {report.firmwareAdjusted.potentialSavings && (
                    <div className="p-2.5 bg-emerald-100/90 border border-emerald-300 rounded text-xs text-emerald-950 font-medium flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
                      <div>
                        <strong className="text-emerald-900">Potential savings:</strong>{' '}
                        {report.firmwareAdjusted.potentialSavings.message}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {report.firmwareAdjusted.rankings.map((rc) => (
                      <div key={rc.rank} className="p-2.5 bg-white rounded border border-sky-200 text-xs">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-sky-700 text-white flex items-center justify-center font-mono text-2xs font-bold shrink-0">
                              {rc.rank}
                            </span>
                            <span className="font-bold text-slate-900">{rc.root_cause}</span>
                            {!isHistoricalRootCause(rc.root_cause) && (
                              <span className="px-1.5 py-0.5 text-2xs font-semibold bg-amber-100 text-amber-900 rounded border border-amber-300">
                                AI hypothesis — not a historical root-cause category
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0 font-mono text-slate-700">
                            <span className="font-bold text-sky-800">{rc.likelihood_percent}%</span>
                            <span className="text-slate-400">({rc.count} WOs)</span>
                          </div>
                        </div>

                        {/* Percentage Bar */}
                        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              rc.rank === 1 ? 'bg-sky-600' : 'bg-slate-400'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(5, rc.likelihood_percent))}%` }}
                          />
                        </div>

                        {rc.adjustment_rationale && (
                          <p className="text-2xs text-sky-900 font-medium mt-1.5 flex items-start gap-1">
                            <Info className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                            <span>{rc.adjustment_rationale}</span>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. FLEET BASELINE RANKING */}
              {(reportViewTab === 'all' || reportViewTab === 'likelihood') && (
                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <span>
                        {report.escalation.triggered || report.firmwareAdjusted
                          ? 'Fleet baseline'
                          : 'Root Cause Likelihood Ranking (Fleet Baseline)'}
                      </span>
                      <span className="text-2xs font-normal text-slate-500 font-sans">
                        (Fleet frequency distribution: {model} {errorCode !== 'not provided' ? `· ${errorCode}` : ''})
                      </span>
                    </h3>
                  </div>

                  <div className="space-y-2.5">
                    {report.rankings.map((rc) => (
                      <div key={rc.rank} className="p-2.5 bg-slate-50 rounded border border-slate-200 text-xs">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center font-mono text-2xs font-bold shrink-0">
                              {rc.rank}
                            </span>
                            <span className="font-semibold text-slate-900">{rc.root_cause}</span>
                            {!isHistoricalRootCause(rc.root_cause) && (
                              <span className="px-1.5 py-0.5 text-2xs font-semibold bg-amber-100 text-amber-900 rounded border border-amber-300">
                                AI hypothesis — not a historical root-cause category
                              </span>
                            )}
                            {rc.adjusted && (
                              <span className="px-1.5 py-0.5 text-2xs font-semibold bg-emerald-100 text-emerald-800 rounded">
                                Adjusted from Notes
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0 font-mono text-slate-700">
                            <span className="font-bold text-slate-900">{rc.likelihood_percent}%</span>
                            <span className="text-slate-400">({rc.count} WOs)</span>
                          </div>
                        </div>

                        {/* Percentage Bar */}
                        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              rc.rank === 1 ? 'bg-emerald-600' : 'bg-slate-400'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(5, rc.likelihood_percent))}%` }}
                          />
                        </div>

                        {rc.adjustment_rationale && (
                          <p className="text-2xs text-emerald-700 font-medium mt-1.5 flex items-center gap-1">
                            <Info className="w-3 h-3 shrink-0" />
                            <span>{rc.adjustment_rationale}</span>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Diagnostic Test Sequence */}
              {(reportViewTab === 'all' || reportViewTab === 'pvt') && (
                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <span>
                        {report.escalation.triggered ? '3. Verification Sequence' : '2. Diagnostic Test Sequence'}
                      </span>
                      <span className="text-2xs font-normal text-slate-500 font-sans">
                        ({report.escalation.triggered ? 'Escalation telemetry & inspection' : 'Ordered from quickest/cheapest to most invasive'})
                      </span>
                    </h3>
                  </div>

                  <div className="space-y-2">
                    {report.diagnosticSteps.map((step) => {
                      const costColor =
                        step.cost_tier === 'free'
                          ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                          : step.cost_tier === 'low'
                          ? 'text-sky-700 bg-sky-50 border-sky-200'
                          : step.cost_tier === 'calibration'
                          ? 'text-amber-700 bg-amber-50 border-amber-200'
                          : 'text-purple-700 bg-purple-50 border-purple-200';

                      return (
                        <div
                          key={step.step_number}
                          className="p-2.5 rounded border border-slate-200 bg-slate-50 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-2xs font-bold text-slate-500">
                                STEP {step.step_number}
                              </span>
                              <span className="font-semibold text-slate-900">{step.title}</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className={`px-1.5 py-0.5 text-2xs rounded border uppercase font-mono font-medium ${costColor}`}>
                                {step.cost_tier}
                              </span>
                              <span className="text-2xs text-slate-500 capitalize">
                                {step.invasive_tier}
                              </span>
                            </div>
                          </div>
                          <p className="text-slate-700 text-xs leading-normal">
                            {step.instruction}
                          </p>
                          {step.threshold_spec && (
                            <div className="text-2xs font-mono text-slate-600 bg-white p-1 rounded border border-slate-200">
                              {step.threshold_spec}
                            </div>
                          )}
                          {step.manual_ref && (
                            <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 text-2xs">
                              <span className="text-slate-500 font-sans">OEM Tech Manual Citation:</span>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenServiceManual?.({
                                    sectionId: report.oemManual?.primary_section.id,
                                    page: report.oemManual?.primary_section.start_page,
                                  });
                                }}
                                className="font-mono text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1 transition-colors"
                                title="Open this protocol in OEM Technical Service Manual"
                              >
                                <BookOpen className="w-2.5 h-2.5 text-emerald-700" />
                                <span>{step.manual_ref}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Plan & Parts */}
              {(reportViewTab === 'all' || reportViewTab === 'repair') && (
                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      {report.topCauseActionPlan.isEscalationPlan
                        ? '4. Escalation Protocol: Verify & Document'
                        : '3. Routine Action Plan for Top Cause'}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-700 font-mono">
                        {report.topCauseActionPlan.root_cause}
                      </span>
                      {!isHistoricalRootCause(report.topCauseActionPlan.root_cause) && (
                        <span className="px-1.5 py-0.5 text-2xs font-semibold bg-amber-100 text-amber-900 rounded border border-amber-300 font-sans">
                          AI hypothesis — not a historical root-cause category
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Repair Steps / Verify and document for escalation */}
                  <div className="space-y-1.5 mb-4">
                    <span className="text-2xs font-bold uppercase tracking-wider text-slate-600 block">
                      {report.topCauseActionPlan.isEscalationPlan
                        ? 'Verify and document for escalation:'
                        : 'Repair steps:'}
                    </span>
                    {report.topCauseActionPlan.repair_steps.map((st, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-800">
                        <span className="font-mono text-emerald-600 font-bold shrink-0">{i + 1}.</span>
                        <span className="leading-normal">{st}</span>
                      </div>
                    ))}
                  </div>

                  {/* Parts Requirement Table: Show parts only under "If review approves repair" */}
                  <div className="mb-4">
                    <span className="text-2xs font-bold uppercase tracking-wider text-slate-600 block mb-1.5">
                      {report.topCauseActionPlan.isEscalationPlan
                        ? 'If review approves repair:'
                        : 'Required Replacement Parts:'}
                    </span>

                    {report.topCauseActionPlan.isEscalationPlan && (
                      <div className="p-2 mb-2 bg-amber-50 rounded border border-amber-200 text-2xs text-amber-900 font-medium">
                        ⚠️ <strong>Biomedical Notice:</strong> Do not order or install replacement parts routinely under escalation. The parts below are cataloged strictly for quotation in the event that Clinical Engineering leadership approves component repair rather than decommissioning.
                      </div>
                    )}

                    {report.topCauseActionPlan.parts.length > 0 ? (
                      <div className="border border-slate-200 rounded overflow-hidden">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 font-medium">
                            <tr>
                              <th className="p-2">Part Number</th>
                              <th className="p-2">Description</th>
                              <th className="p-2">Manual Diagram</th>
                              <th className="p-2 text-right">Cost (USD)</th>
                              <th className="p-2 text-right">Stock</th>
                              <th className="p-2 text-right">Lead Time</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {report.topCauseActionPlan.parts.map((part) => {
                              const diagInfo = findDiagramForPart(part.part_number);
                              const sectInfo = findSectionForPart(part.part_number);

                              return (
                                <tr key={part.part_number} className="hover:bg-slate-50 font-mono">
                                  <td className="p-2 font-bold text-emerald-700">{part.part_number}</td>
                                  <td className="p-2 font-sans text-slate-900">{part.description}</td>
                                  <td className="p-2 font-sans">
                                    {diagInfo ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onOpenServiceManual?.({
                                            diagramId: diagInfo.diagram.id,
                                            page: diagInfo.diagram.page,
                                          })
                                        }
                                        className="text-2xs font-mono font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded px-1.5 py-0.5 flex items-center gap-1 transition-colors"
                                        title={`Open ${diagInfo.diagram.figure} callout #${diagInfo.callout.callout_id} in OEM Service Manual`}
                                      >
                                        <Layers className="w-2.5 h-2.5 text-amber-600" />
                                        <span>
                                          {diagInfo.diagram.figure} (#{diagInfo.callout.callout_id})
                                        </span>
                                      </button>
                                    ) : sectInfo ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onOpenServiceManual?.({
                                            sectionId: sectInfo.id,
                                            page: sectInfo.start_page,
                                          })
                                        }
                                        className="text-2xs font-mono font-medium text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-300 rounded px-1.5 py-0.5 flex items-center gap-1 transition-colors"
                                        title={`Open ${sectInfo.section_number} in OEM Service Manual`}
                                      >
                                        <BookOpen className="w-2.5 h-2.5 text-sky-600" />
                                        <span>{sectInfo.section_number}</span>
                                      </button>
                                    ) : (
                                      <span className="text-2xs text-slate-400 font-sans italic">Section 6 IPB</span>
                                    )}
                                  </td>
                                  <td className="p-2 text-right tabular-nums">${part.unit_cost_usd.toFixed(2)}</td>
                                  <td className="p-2 text-right tabular-nums">
                                    <span
                                      className={
                                        part.in_stock_qty === 0
                                          ? 'text-red-600 font-bold'
                                          : part.in_stock_qty < 3
                                          ? 'text-amber-600'
                                          : 'text-slate-700'
                                      }
                                    >
                                      {part.in_stock_qty} in stock
                                    </span>
                                  </td>
                                  <td className="p-2 text-right tabular-nums">{part.lead_time_days} days</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="p-2.5 bg-emerald-50/70 rounded border border-emerald-200 text-xs text-emerald-950 font-medium">
                          No hardware parts required for {report.topCauseActionPlan.root_cause}. Follow procedural steps below.
                        </div>

                        {/* Potential Savings Banner (Requirement 6) */}
                        {report.potentialSavings && (
                          <div className="p-2.5 bg-emerald-100/90 border border-emerald-300 rounded text-xs text-emerald-950 font-medium flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
                            <div>
                              <strong className="text-emerald-900">Potential savings:</strong>{' '}
                              {report.potentialSavings.message}
                            </div>
                          </div>
                        )}

                        {/* If this fails, next part: (Requirement 4) */}
                        {report.topCauseActionPlan.nextPartIfFails && (
                          <div className="p-3 bg-amber-50/80 rounded border border-amber-300 text-xs">
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="flex items-center gap-1.5 font-bold text-amber-900">
                                <Package className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                <span>If this fails, next part:</span>
                              </div>
                              {(() => {
                                const dInfo = findDiagramForPart(report.topCauseActionPlan.nextPartIfFails.part_number);
                                if (!dInfo) return null;
                                return (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOpenServiceManual?.({
                                        diagramId: dInfo.diagram.id,
                                        page: dInfo.diagram.page,
                                      })
                                    }
                                    className="text-2xs font-mono text-amber-800 bg-amber-100 hover:bg-amber-200 px-2 py-0.5 rounded border border-amber-300 flex items-center gap-1 transition-colors"
                                    title="Open in OEM Technical Service Manual Diagram"
                                  >
                                    <Layers className="w-3 h-3 text-amber-700" />
                                    <span>{dInfo.diagram.figure} (#{dInfo.callout.callout_id}) →</span>
                                  </button>
                                );
                              })()}
                            </div>
                            <div className="bg-white p-2.5 rounded border border-amber-200 text-xs space-y-1 font-mono">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-900">
                                  {report.topCauseActionPlan.nextPartIfFails.part_number}
                                </span>
                                <span className="font-bold text-emerald-700">
                                  ${report.topCauseActionPlan.nextPartIfFails.unit_cost_usd.toFixed(2)}
                                </span>
                              </div>
                              <div className="font-sans text-slate-700 text-xs">
                                {report.topCauseActionPlan.nextPartIfFails.description}
                              </div>
                              <div className="flex items-center justify-between text-2xs text-slate-500 pt-1 border-t border-slate-100">
                                <span className="font-medium text-emerald-800">
                                  {report.topCauseActionPlan.nextPartIfFails.in_stock_qty} in stock
                                </span>
                                <span>
                                  Lead time: {report.topCauseActionPlan.nextPartIfFails.lead_time_days} days
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Calibrations and Post-Repair Tests */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200 text-xs">
                    <div>
                      <span className="text-2xs font-bold uppercase tracking-wider text-slate-600 block mb-1">
                        {report.topCauseActionPlan.isEscalationPlan
                          ? 'If review approves repair — Required Calibrations:'
                          : 'Required Calibrations:'}
                      </span>
                      {report.topCauseActionPlan.required_calibrations.length > 0 ? (
                        <ul className="space-y-1">
                          {report.topCauseActionPlan.required_calibrations.map((c, i) => (
                            <li key={i} className="flex items-center gap-1.5 text-slate-800">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>{c}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-slate-500 italic">None required</span>
                      )}
                    </div>

                    <div>
                      <span className="text-2xs font-bold uppercase tracking-wider text-slate-600 block mb-1">
                        {report.topCauseActionPlan.isEscalationPlan
                          ? 'If review approves repair — Required Post-Repair Tests:'
                          : 'Required Post-Repair Tests:'}
                      </span>
                      <ul className="space-y-1">
                        {report.topCauseActionPlan.post_repair_tests.map((t, i) => (
                          <li key={i} className="flex items-center gap-1.5 text-slate-800">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{t}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* 4. Known Misdiagnosis Traps */}
              {(reportViewTab === 'all' || reportViewTab === 'pvt' || reportViewTab === 'repair') && report.misdiagnosisTraps.length > 0 && (
                <div className="bg-amber-50/60 p-4 rounded-lg border border-amber-300 shadow-xs">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                      Known Misdiagnosis Traps (From Work Order Failures)
                    </h3>
                  </div>

                  <div className="space-y-3">
                    {report.misdiagnosisTraps.map((trap, idx) => (
                      <div key={idx} className="bg-white p-3 rounded border border-amber-200 text-xs space-y-2">
                        <div className="font-bold text-amber-900 flex items-center gap-1.5">
                          <span>⚠️ {trap.trap_name}</span>
                        </div>
                        {trap.failed_action_summary && (
                          <div className="px-2.5 py-1.5 bg-amber-100/90 text-amber-950 font-bold rounded border border-amber-300 text-xs flex items-center gap-2">
                            <RotateCcw className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                            <span>{trap.failed_action_summary}</span>
                          </div>
                        )}
                        <p className="text-slate-700 leading-normal">{trap.description}</p>
                        <div className="bg-amber-50 p-2 rounded border border-amber-200/60 text-2xs text-amber-900 font-medium">
                          <strong>Prevention Rule:</strong> {trap.prevention_rule}
                        </div>
                        <div className="text-2xs text-slate-500 font-mono">
                          Documented repeat failures: {trap.supporting_work_orders.map(w => `${w.prior_wo}→${w.follow_up_wo} (${w.asset_id})`).join(', ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white p-12 text-center rounded-lg border border-slate-200 text-slate-500">
              <Wrench className="w-8 h-8 mx-auto text-slate-400 mb-2" />
              <p className="text-sm font-medium text-slate-700">Awaiting Case Input</p>
              <p className="text-xs text-slate-500 mt-1">
                Configure case parameters or click any preset above to execute evidence-based diagnosis.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
