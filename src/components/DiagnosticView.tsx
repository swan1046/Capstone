import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CornerDownLeft,
  Cpu,
  Database,
  ExternalLink,
  FileText,
  HelpCircle,
  Info,
  Layers,
  LogIn,
  Package,
  Play,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import ConsultMarkdown from './ConsultMarkdown.tsx';
import {
  saveDiagnosticCaseWithSession,
  subscribeDiagnosticCases,
  SavedDiagnosticCase,
} from '../services/userDataService.ts';
import {
  assets,
  checkIntakeConflict,
  errorCodes,
  getAssetById,
  isVagueInput,
  repairs,
  repairsByAsset,
  runDiagnosis,
  runTriage,
} from '../services/diagnosticEngine.ts';
import pvtRecordsData from '../data/pvtRecords.json';
import { getMatchingFaultTree } from '../data/troubleshootingGuide.ts';
import {
  DeviceModel,
  DiagnosticCaseInput,
  DiagnosticReport,
  PvtRecord,
  RootCauseRanking,
  TriageReport,
  WorkOrder,
} from '../types/index.ts';

const pvtRecords: PvtRecord[] = pvtRecordsData as unknown as PvtRecord[];

interface DiagnosticViewProps {
  presetCase?: DiagnosticCaseInput | null;
  onClearPreset?: () => void;
  onOpenServiceGuide?: (target?: { sectionId?: string }) => void;
  onAssetChange?: (assetId: string | null) => void;
  onNavigateTab?: (tab: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  content: string;
  // True for "Consult unavailable" notices. These are shown to the technician
  // but never sent back to Gemini as conversation history.
  isError?: boolean;
}

export const DiagnosticView: React.FC<DiagnosticViewProps> = ({
  presetCase,
  onClearPreset,
  onOpenServiceGuide,
  onAssetChange,
  onNavigateTab,
}) => {
  // Case Intake Form State - empty / default on load
  const [assetId, setAssetId] = useState<string>('PM-1037');
  const [errorCode, setErrorCode] = useState<string>('EV-101');
  const [reportedProblem, setReportedProblem] = useState<string>(
    'Check IV set alarm, no restriction'
  );
  const [technicianNotes, setTechnicianNotes] = useState<string>('');

  // Asset Search and Dropdown Autocomplete
  const [assetSearch, setAssetSearch] = useState<string>('PM-1037');
  const [isAssetDropdownOpen, setIsAssetDropdownOpen] = useState<boolean>(false);
  const assetDropdownRef = useRef<HTMLDivElement>(null);

  // Diagnostic Results State
  // CRITICAL: On load show only the intake form and an empty center panel.
  // Result cards appear ONLY after Run diagnosis is clicked!
  const [report, setReport] = useState<DiagnosticReport | null>(null);
  const [triageReport, setTriageReport] = useState<TriageReport | null>(null);
  const [isDiagnosed, setIsDiagnosed] = useState<boolean>(false);

  // Protocol interactive records
  const [step1Record, setStep1Record] = useState<'none' | 'reproduced' | 'passed'>('none');
  const [showPartsCollapse, setShowPartsCollapse] = useState<boolean>(false);

  // Compliance gate checks
  const [complianceChecks, setComplianceChecks] = useState<Record<string, boolean>>({});

  // BMET Consult Chat State - No pre-written fake conversation
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  // Increments whenever the module changes, so a late reply about the previous
  // module is discarded instead of appearing in the new module's conversation.
  const chatSessionRef = useRef(0);

  // Each module gets its own Consult conversation. Without this, the previous
  // module's questions and answers were sent to Gemini as history for the new one.
  useEffect(() => {
    chatSessionRef.current += 1;
    setChatMessages([]);
    setIsChatLoading(false);
  }, [assetId]);

  // User Authentication & Firestore Database Persistence
  const { user, userProfile, signIn } = useAuth();
  const [userSavedCases, setUserSavedCases] = useState<SavedDiagnosticCase[]>([]);
  const [isSavingCase, setIsSavingCase] = useState<boolean>(false);
  const [caseSavedTimestamp, setCaseSavedTimestamp] = useState<string | null>(null);
  const [showSavedCasesDrawer, setShowSavedCasesDrawer] = useState<boolean>(false);

  useEffect(() => {
    if (!user) {
      setUserSavedCases([]);
      return;
    }
    const unsub = subscribeDiagnosticCases(user.uid, (cases) => {
      setUserSavedCases(cases);
    });
    return () => unsub();
  }, [user]);

  const handleSaveCaseToBench = async () => {
    if (!user) {
      try {
        await signIn();
      } catch (err) {
        console.error('Sign-in error:', err);
      }
      return;
    }
    setIsSavingCase(true);
    try {
      const isAssetValid = assetId && assetId !== 'not provided' && assetId.trim() !== '';
      const topCause = report?.rankings?.[0]?.root_cause || (triageReport ? 'Triage Intake Sequence' : 'General Evaluation');
      const cleared = Object.entries(complianceChecks).filter(([_, v]) => v).map(([k]) => k);

      // 1. Diagnostic Case fields
      const caseData = {
        assetId: isAssetValid ? assetId : 'Generic Module',
        serialNumber: currentAsset?.serial_number || '',
        firmware: isAssetValid && currentAsset ? currentAsset.firmware_version : '9.14.0-sim',
        errorCode: errorCode || 'NONE',
        reportedProblem: reportedProblem || '',
        technicianNotes: technicianNotes || '',
        topCause,
        isEscalation: !!report?.escalation?.triggered,
        clearedTests: cleared,
      };

      // 2. Generate Bench Session with Questions
      let questionsGenerated: string[] = [];
      let questionsSummary = '';

      if (triageReport?.clinicalQuestions && triageReport.clinicalQuestions.length > 0) {
        questionsGenerated = triageReport.clinicalQuestions;
        questionsSummary = `${questionsGenerated.length} clinical inquiry questions generated for floor nursing triage.`;
      } else if (report) {
        questionsGenerated = [
          `Does downstream transducer baseline zero-offset exceed +0.50 psi threshold during initial gauge check?`,
          `Has upper or lower door hinge pin developed vertical play exceeding 0.015 inches?`,
          `Did error code ${errorCode} reproduce using a fresh dedicated infusion set at 125 mL/hr?`,
          `Are left and right IUI leaf-spring gold contacts and Flo-Stop sensors free of medication residue?`,
        ];
        questionsSummary = `${questionsGenerated.length} technical verification questions generated for ${topCause} (${errorCode}).`;
      } else {
        questionsGenerated = [
          `Which channel (A, B, C, or D) was the module assigned to when the issue occurred?`,
          `Did the alarm occur immediately upon power-on or during an active infusion?`,
        ];
        questionsSummary = `2 standard bench intake verification questions generated.`;
      }

      // 3. Save case + linked History entry atomically
      await saveDiagnosticCaseWithSession(user.uid, caseData, {
        date: new Date().toISOString(),
        jobTitle: userProfile?.displayName ? `${userProfile.displayName} (BMET II)` : 'Biomedical Equipment Technician (BMET II)',
        questionsGenerated,
        questionsSummary,
        assetId: isAssetValid ? assetId : 'Generic Module',
        errorCode: errorCode || 'NONE',
        reportedProblem: reportedProblem || '',
        topCause,
        notes: technicianNotes || 'Diagnostic evaluation and generated technical questions saved.',
      });

      setCaseSavedTimestamp(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch (err) {
      console.error('Failed to save diagnostic case to Firestore:', err);
    } finally {
      setIsSavingCase(false);
    }
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (assetDropdownRef.current && !assetDropdownRef.current.contains(e.target as Node)) {
        setIsAssetDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter assets for search dropdown
  const filteredAssets = useMemo(() => {
    if (!assetSearch.trim()) return assets.slice(0, 10);
    const q = assetSearch.toUpperCase().trim();
    return assets.filter((a) => a.asset_id.includes(q) || a.serial_number.includes(q)).slice(0, 12);
  }, [assetSearch]);

  // Current selected asset metadata
  const currentAsset = useMemo(() => {
    if (!assetId || assetId === 'not provided') return undefined;
    return getAssetById(assetId);
  }, [assetId]);

  const hostPcu = useMemo(() => {
    if (!currentAsset) return 'PCU-8015 (Ch. B)';
    const num = parseInt(currentAsset.asset_id.replace('PM-', ''), 10) || 1000;
    const channels = ['Ch. A', 'Ch. B', 'Ch. C', 'Ch. D'];
    const ch = channels[num % 4];
    return `PCU-8015 (${ch})`;
  }, [currentAsset]);

  // Handle asset selection
  const handleSelectAsset = (selectedId: string) => {
    setAssetId(selectedId);
    setAssetSearch(selectedId);
    setIsAssetDropdownOpen(false);
    if (onAssetChange) {
      onAssetChange(selectedId !== 'not provided' ? selectedId : null);
    }
  };

  // Presets pre-fill the form ONLY; the user still clicks Run diagnosis.
  useEffect(() => {
    if (presetCase) {
      const pAsset = presetCase.assetId || 'not provided';
      setAssetId(pAsset);
      setAssetSearch(pAsset === 'not provided' ? '' : pAsset);
      setErrorCode(presetCase.errorCode || 'NONE');
      setReportedProblem(presetCase.reportedProblem || '');
      setTechnicianNotes(presetCase.technicianNotes || '');
      if (onAssetChange) {
        onAssetChange(pAsset !== 'not provided' ? pAsset : null);
      }
      // Reset diagnostic state: user clicks Run diagnosis
      setReport(null);
      setTriageReport(null);
      setIsDiagnosed(false);
      if (onClearPreset) onClearPreset();
    }
  }, [presetCase]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Execute diagnosis ONLY when "Run diagnosis" is clicked
  const handleRunDiagnosis = () => {
    const isAssetValid = assetId && assetId !== 'not provided' && assetId.trim() !== '';
    const caseInput: DiagnosticCaseInput = {
      model: '8100',
      firmware: isAssetValid && currentAsset ? currentAsset.firmware_version : 'not provided',
      errorCode,
      reportedProblem,
      assetId: isAssetValid ? assetId : 'not provided',
      facility: isAssetValid && currentAsset ? currentAsset.facility : 'not provided',
      technicianNotes,
    };

    const result = runDiagnosis(caseInput);
    if ('isTriageMode' in result && result.isTriageMode) {
      setTriageReport(result as TriageReport);
      setReport(null);
      setIsDiagnosed(true);
      return;
    }

    const diagReport = result as DiagnosticReport;
    setReport(diagReport);
    setTriageReport(null);
    setIsDiagnosed(true);
  };

  // BMET Consult Chat
  const handleChatSend = async (customPrompt?: string) => {
    const textToSend = customPrompt || chatInput.trim();
    if (!textToSend || isChatLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content: textToSend,
    };

    setChatMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setChatInput('');
    setIsChatLoading(true);

    const sessionId = chatSessionRef.current;
    const addAssistantMessage = (content: string, isError = false) => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          content,
          isError,
        },
      ]);
      setIsChatLoading(false);
    };

    const isAssetValid = assetId && assetId !== 'not provided' && assetId.trim() !== '';
    const activeFw = isAssetValid && currentAsset ? currentAsset.firmware_version : 'not provided';
    const targetWOs = isAssetValid ? repairs.filter((r) => r.asset_id === assetId) : [];
    const targetPVT = isAssetValid && currentAsset
      ? pvtRecords.filter((p) => p['Serial No.'] === currentAsset.serial_number)
      : [];

    try {
      const historyPayload = chatMessages
        .filter((m) => !m.isError)
        .slice(-6)
        .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.content,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload,
          assetId: isAssetValid ? assetId : 'not provided',
          serialNumber: isAssetValid && currentAsset ? currentAsset.serial_number : 'not provided',
          firmware: activeFw,
          errorCode: errorCode || 'NONE',
          reportedProblem: reportedProblem || 'not provided',
          assetWorkOrders: targetWOs,
          pvtRecords: targetPVT,
        }),
      });

      if (sessionId !== chatSessionRef.current) return; // module changed while waiting

      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.reply === 'string' && data.reply.trim()) {
        addAssistantMessage(data.reply);
        return;
      }
      addAssistantMessage(
        `BMET Consult is unavailable${data.error ? `: ${data.error}` : ` (server returned ${res.status})`}. ` +
          'No AI answer was generated. The ranked causes and repair protocol on this page are unaffected; ' +
          'use the Service Guide for limits and procedures.',
        true
      );
    } catch {
      if (sessionId !== chatSessionRef.current) return;
      addAssistantMessage(
        'BMET Consult could not reach the server, so no AI answer was generated. ' +
          'The ranked causes and repair protocol on this page are unaffected; use the Service Guide for limits and procedures.',
        true
      );
    }
  };

  const clearedComplianceCount = Object.values(complianceChecks).filter(Boolean).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* 3 Columns Layout: Left (Intake Form) | Center (Results) | Right (BMET Consult AI) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================
            COLUMN 1: CASE INTAKE FORM (Left Column - 3.5 cols)
            ======================================================== */}
        <div className="lg:col-span-3 space-y-4">
          {/* Bench Safety Mandate Box */}
          <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-950 space-y-1.5 shadow-xs">
            <div className="flex items-center gap-1.5 text-2xs font-mono font-bold uppercase tracking-wider text-amber-800">
              <span className="w-3.5 h-3.5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center text-3xs font-extrabold">
                !
              </span>
              <span>BENCH SAFETY MANDATE</span>
            </div>
            <p className="text-2xs text-amber-900 leading-relaxed font-sans">
              Suspected occlusion fault — keep module tagged out until PVT passes. Do not return to floor rotation or attach to bedside PC Unit.
            </p>
          </div>

          {/* Intake Form Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-3xs font-mono font-bold uppercase tracking-wider text-emerald-700 block">
                  TRIAGE INTAKE FORM
                </span>
                <h2 className="text-sm font-bold text-slate-900">Case Intake</h2>
              </div>
              <div className="flex items-center gap-1.5">
                {user && userSavedCases.length > 0 && (
                  <button
                    onClick={() => setShowSavedCasesDrawer(true)}
                    className="px-2 py-0.5 rounded text-3xs font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors flex items-center gap-1 cursor-pointer"
                    title="View your saved bench cases"
                  >
                    <Bookmark className="w-2.5 h-2.5" />
                    <span>Saved ({userSavedCases.length})</span>
                  </button>
                )}
                <span className="px-2 py-0.5 rounded text-3xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                  Alaris 8100
                </span>
              </div>
            </div>

            {/* Asset ID Search with Autocomplete */}
            <div className="space-y-1.5 relative" ref={assetDropdownRef}>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-800">Pump Module Asset ID</label>
                <span className="text-3xs text-slate-400 font-mono">Alaris 8100 Series</span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={assetSearch}
                  onFocus={() => setIsAssetDropdownOpen(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAssetSearch(val);
                    setIsAssetDropdownOpen(true);
                    const trimmed = val.trim();
                    if (!trimmed || trimmed.toLowerCase() === 'not provided') {
                      setAssetId('not provided');
                      if (onAssetChange) onAssetChange(null);
                    } else {
                      const matched = assets.find(
                        (a) =>
                          a.asset_id.toUpperCase() === trimmed.toUpperCase() ||
                          a.serial_number.toUpperCase() === trimmed.toUpperCase()
                      );
                      if (matched) {
                        setAssetId(matched.asset_id);
                        if (onAssetChange) onAssetChange(matched.asset_id);
                      } else {
                        setAssetId(trimmed);
                        if (onAssetChange) onAssetChange(null);
                      }
                    }
                  }}
                  placeholder="e.g. PM-1037 or 'not provided'"
                  className="w-full text-xs font-mono font-medium bg-slate-50 border border-slate-300 rounded-md pl-8 pr-8 py-2 text-slate-900 focus:outline-emerald-500"
                />
                {assetId && assetId !== 'not provided' && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 absolute right-3 top-3"></span>
                )}
              </div>

              {/* Autocomplete dropdown */}
              {isAssetDropdownOpen && (
                <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-300 rounded-lg shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
                  <div
                    onClick={() => handleSelectAsset('not provided')}
                    className="p-2 hover:bg-slate-50 cursor-pointer text-slate-600 font-sans italic"
                  >
                    No asset ID (Triage intake)
                  </div>
                  {filteredAssets.map((a) => (
                    <div
                      key={a.asset_id}
                      onClick={() => handleSelectAsset(a.asset_id)}
                      className="p-2 hover:bg-emerald-50 cursor-pointer flex items-center justify-between font-mono"
                    >
                      <div>
                        <strong className="text-slate-900">{a.asset_id}</strong>
                        <span className="text-slate-400 text-3xs ml-1.5">SN: {a.serial_number}</span>
                      </div>
                      <span className="text-3xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {a.firmware_version}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Active Asset Chips - Hidden if assetId is cleared or 'not provided' */}
              {assetId && assetId !== 'not provided' && currentAsset && (
                <div className="flex flex-wrap gap-1.5 pt-1 font-mono text-3xs">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    FW: <strong>{currentAsset.firmware_version}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 truncate max-w-[190px]">
                    {currentAsset.facility}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    Host PC Unit: <strong>{hostPcu}</strong>
                  </span>
                </div>
              )}
            </div>

            {/* Event Code Reported Dropdown - STRICTLY from errorCodes.json */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-800">Event Code Reported</label>
                <span className="text-3xs font-mono font-bold text-slate-400 uppercase">OEM Code</span>
              </div>
              <select
                value={errorCode}
                onChange={(e) => setErrorCode(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-slate-900 font-mono focus:outline-emerald-500 cursor-pointer"
              >
                {errorCodes.map((ec) => (
                  <option key={ec.error_code} value={ec.error_code}>
                    {ec.error_code === 'NONE'
                      ? 'NONE · No error code reported (Triage Mode)'
                      : `${ec.error_code} · ${ec.name}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Reported Problem (Clinical floor note) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-800">
                  Reported Problem (Clinical floor note)
                </label>
                <span className="text-3xs font-mono text-slate-400 uppercase">Verbatim intake</span>
              </div>
              <textarea
                value={reportedProblem}
                onChange={(e) => setReportedProblem(e.target.value)}
                rows={3}
                placeholder="Paste verbatim nursing problem statement..."
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md p-2.5 text-slate-900 focus:outline-emerald-500 leading-normal"
              />
            </div>

            {/* Technician Findings / Bench Notes */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-800">
                  Technician Bench Observations
                </label>
                <span className="text-3xs font-mono text-slate-400 uppercase">Optional</span>
              </div>
              <input
                type="text"
                value={technicianNotes}
                onChange={(e) => setTechnicianNotes(e.target.value)}
                placeholder="e.g. Visual observations, line clamp check, zero-offset..."
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:outline-emerald-500"
              />
            </div>

            {/* Big Run Diagnosis Button */}
            <button
              onClick={handleRunDiagnosis}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Run Diagnosis</span>
            </button>
          </div>
        </div>

        {/* ========================================================
            COLUMN 2: RESULT CARDS HIERARCHY (Center Column - 5.5 cols)
            ======================================================== */}
        <div className="lg:col-span-5 space-y-5">
          {/* EMPTY STATE ON LOAD: Show only when not yet diagnosed */}
          {!isDiagnosed && (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
                <Wrench className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-800">
                  Fill the intake and click Run diagnosis
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Select an Alaris 8100 Pump Module, verify the reported event code and clinical description, then click Run Diagnosis to evaluate fleet probabilities, misdiagnosis traps, and Rule §3.1 escalation.
                </p>
              </div>
            </div>
          )}

          {/* Database Persistence Banner */}
          {isDiagnosed && (
            <div className="bg-slate-900 text-white rounded-xl p-3 border border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
                  <Database className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-2xs font-bold text-slate-200">
                    {user ? `Technician Record · ${user.email}` : 'Persist Evaluation to Cloud Database'}
                  </div>
                  <div className="text-3xs text-slate-400 font-mono">
                    {user
                      ? caseSavedTimestamp
                        ? `Evaluation synced to your Firestore database at ${caseSavedTimestamp}`
                        : 'Save this diagnostic run to your private bench history'
                      : 'Sign in to save evaluations and track pump module lockouts'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {user ? (
                  <button
                    onClick={handleSaveCaseToBench}
                    disabled={isSavingCase}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs rounded-md shadow-xs transition-colors cursor-pointer"
                  >
                    {isSavingCase ? (
                      <span>Saving...</span>
                    ) : caseSavedTimestamp ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-950" />
                        <span>Updated on Bench</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>Save Case to My Bench</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    onClick={() => signIn()}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold text-xs rounded-md border border-slate-700 transition-colors cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Sign In to Save</span>
                  </button>
                )}

                {userSavedCases.length > 0 && (
                  <button
                    onClick={() => setShowSavedCasesDrawer(true)}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs rounded-md border border-slate-700 transition-colors font-mono text-3xs cursor-pointer"
                  >
                    My Cases ({userSavedCases.length})
                  </button>
                )}

                {onNavigateTab && (
                  <button
                    onClick={() => onNavigateTab('bench-history')}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 hover:text-emerald-200 text-xs rounded-md border border-slate-700 transition-colors font-mono text-3xs cursor-pointer flex items-center gap-1"
                    title="View Bench Sessions History"
                  >
                    <Clock className="w-3 h-3 text-emerald-400" />
                    <span>History</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 1. Escalation Alert Banner (Rule §3.1) OR Triage Mode Card */}
          {isDiagnosed && report?.escalation?.triggered && (
            <div className="bg-white rounded-xl border border-rose-300 shadow-xs overflow-hidden">
              {/* Red Header Bar */}
              <div className="bg-rose-600 text-white px-4 py-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 text-white" />
                  <span className="text-2xs font-mono font-bold uppercase tracking-wider">
                    ESCALATION ALERT · SAFETY STOP
                  </span>
                </div>
                <span className="text-3xs font-mono font-bold px-2 py-0.5 rounded bg-white/20 text-white border border-white/30 uppercase">
                  Rule §3.1 (Recurring Subsystem)
                </span>
              </div>

              {/* Escalation Content */}
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">
                    {report.escalation.repair_count_12m} Pressure / Occlusion repairs in last 12 months ({report.escalation.lifetime_repair_count} lifetime) — routine repair replaced by review
                  </h3>
                  <p className="text-2xs text-rose-800 mt-1 leading-relaxed">
                    Automatic preventive lockout active. Asset <strong>{assetId}</strong> exhibits chronic recurring pressure faults on channel assembly. Standard parts-replacement path is suspended pending BMET Supervisor & Quality Engineering sign-off.
                  </p>
                </div>

                {/* Prior Maintenance Records Table from repairs.json */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-2xs">
                    <span className="font-bold text-slate-700 uppercase tracking-wider font-mono text-3xs">
                      PRIOR PRESSURE/OCCLUSION MAINTENANCE RECORDS
                    </span>
                    <span className="text-3xs font-mono font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                      {report.escalation.repairs.length} / 3 THRESHOLD REACHED
                    </span>
                  </div>

                  <div className="bg-slate-50 rounded-lg border border-slate-200 divide-y divide-slate-200 text-2xs font-mono">
                    {report.escalation.repairs.map((r) => (
                      <div key={r.work_order_id} className="p-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 shrink-0">
                          <strong className="text-slate-900">{r.work_order_id}</strong>
                          <span className="text-slate-400">{r.date_reported}</span>
                        </div>
                        <span className="text-slate-700 truncate max-w-[260px]">
                          <strong className="text-rose-700">{r.error_code}</strong> · {r.repair_action}: {r.root_cause}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Triage Mode Card */}
          {isDiagnosed && triageReport && (
            <div className="bg-amber-50 rounded-xl border border-amber-300 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase font-mono">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  <span>TRIAGE MODE ACTIVATED</span>
                </div>
                <span className="text-3xs font-mono font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-950">
                  Generic Intake
                </span>
              </div>
              <p className="text-xs text-amber-950 leading-relaxed font-sans">
                The reported complaint is non-specific without an active event code. Follow the standardized non-invasive bench intake procedure before replacing components.
              </p>
              <div className="space-y-1.5 text-xs text-slate-800 bg-white p-3 rounded-lg border border-amber-200">
                <div className="font-semibold text-slate-900 mb-1">Standard Intake Sequence:</div>
                <div className="flex items-start gap-2 text-2xs">
                  <span className="font-bold text-amber-700">1.</span>
                  <span>Inspect bezel corners, door hinges, latch receiver, and IUI connector pins for cracks, bent pins, or fluid residue.</span>
                </div>
                <div className="flex items-start gap-2 text-2xs">
                  <span className="font-bold text-amber-700">2.</span>
                  <span>Attach module to a known-good PC Unit (model 8015) and verify channel communication.</span>
                </div>
                <div className="flex items-start gap-2 text-2xs">
                  <span className="font-bold text-amber-700">3.</span>
                  <span>Query the PC Unit event log to extract historical fault codes.</span>
                </div>
                <div className="flex items-start gap-2 text-2xs">
                  <span className="font-bold text-amber-700">4.</span>
                  <span>Reproduce symptom using a dedicated fresh IV set and verify Flo-Stop engagement.</span>
                </div>
                <div className="flex items-start gap-2 text-2xs">
                  <span className="font-bold text-amber-700">5.</span>
                  <span>Run basic functional checks (display contrast, audio speaker alarm, keypad response).</span>
                </div>
              </div>
            </div>
          )}

          {/* 2. Ranked Causes Card - populated from runDiagnosis() */}
          {isDiagnosed && report && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-3xs font-mono font-bold uppercase tracking-wider text-slate-400 block">
                    DIAGNOSTIC PROBABILITIES
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">Ranked Causes</h3>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-3xs">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    Fleet Model (N={repairs.length} WOs)
                  </span>
                  {report.escalation?.triggered && (
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                      Asset Adjusted
                    </span>
                  )}
                </div>
              </div>

              {/* Ranked List from Diagnostic Engine */}
              <div className="space-y-3 font-sans">
                {report.rankings.map((ranking) => (
                  <div
                    key={ranking.rank}
                    className={`p-3 rounded-lg border space-y-2 ${
                      ranking.rank === 1
                        ? 'border-emerald-200 bg-emerald-50/30'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-2xs ${
                            ranking.rank === 1
                              ? 'bg-emerald-500 text-white'
                              : 'bg-slate-300 text-slate-800'
                          }`}
                        >
                          {ranking.rank}
                        </span>
                        <strong className="text-xs font-bold text-slate-900">
                          {ranking.root_cause}
                        </strong>
                        <button
                          onClick={() => {
                            const tree = getMatchingFaultTree(errorCode, ranking.root_cause);
                            const tId = tree?.id || '4.1';
                            onOpenServiceGuide?.({ sectionId: `fault-${tId.replace('.', '-')}` });
                          }}
                          className="px-1.5 py-0.5 rounded text-3xs font-mono font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer"
                        >
                          TSM ref {getMatchingFaultTree(errorCode, ranking.root_cause)?.id || '4.1'} (synthetic)
                        </button>
                      </div>
                      <div className="text-2xs font-mono font-bold text-slate-700">
                        <span className="text-slate-400 font-normal mr-1.5">{ranking.count} WOs</span>
                        <span className={ranking.rank === 1 ? 'text-emerald-700 text-xs' : ''}>
                          {ranking.likelihood_percent}%
                        </span>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-1.5 rounded-full ${
                          ranking.rank === 1 ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                        style={{ width: `${ranking.likelihood_percent}%` }}
                      ></div>
                    </div>

                    <div className="flex items-center justify-between text-3xs text-slate-600">
                      <span>{ranking.adjustment_rationale || `Failed component: ${ranking.failed_component}`}</span>
                      {ranking.adjusted && (
                        <span className="font-mono text-emerald-700 font-bold shrink-0 ml-2">
                          adjusted
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Ordered Protocol · Cheapest First */}
          {isDiagnosed && report && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-3xs font-mono font-bold uppercase tracking-wider text-slate-400 block">
                    ORDERED PROTOCOL · CHEAPEST FIRST
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    Verify and Document for Escalation
                  </h3>
                </div>
                <span className="text-2xs font-mono text-slate-500">Est. Time: 12 min</span>
              </div>

              <div className="space-y-3 font-sans">
                {report.diagnosticSteps.map((step) => (
                  <div
                    key={step.step_number}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-2xs">
                          {step.step_number}
                        </span>
                        <strong className="text-xs font-bold text-slate-900">
                          {step.title}
                        </strong>
                      </div>
                      <span className="text-3xs font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {step.cost_tier === 'free' ? 'Non-invasive ($0)' : step.cost_tier}
                      </span>
                    </div>
                    <p className="text-2xs text-slate-600 leading-relaxed">
                      {step.instruction}
                    </p>

                    {/* Interactive record buttons for Step 1 */}
                    {step.step_number === 1 && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => setStep1Record('reproduced')}
                          className={`px-3 py-1 rounded text-2xs font-semibold border transition-all cursor-pointer ${
                            step1Record === 'reproduced'
                              ? 'bg-rose-100 border-rose-300 text-rose-800'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          Record: Alarm Reproduced
                        </button>
                        <button
                          onClick={() => setStep1Record('passed')}
                          className={`px-3 py-1 rounded text-2xs font-semibold border transition-all cursor-pointer ${
                            step1Record === 'passed'
                              ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          Record: Passed Normal
                        </button>
                      </div>
                    )}

                    {/* Spec Box if threshold spec provided */}
                    {step.threshold_spec && (
                      <div className="p-2.5 rounded bg-white border border-slate-200 flex items-center justify-between text-2xs font-mono">
                        <span>{step.threshold_spec}</span>
                        <button
                          onClick={() => {
                            const tId = report.matchingFaultTree?.id || '4.1';
                            onOpenServiceGuide?.({ sectionId: `fault-${tId.replace('.', '-')}` });
                          }}
                          className="px-1.5 py-0.5 rounded text-3xs font-mono font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer"
                        >
                          TSM ref {report.matchingFaultTree?.id || '4.1'} (synthetic)
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Collapsible "If review approves repair" Parts Card */}
          {isDiagnosed && report && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <button
                onClick={() => setShowPartsCollapse(!showPartsCollapse)}
                className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-bold text-slate-800">
                    If review approves repair: Hardware Requirements
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {report.topCauseActionPlan.parts.length > 0 && (
                    <span className="text-3xs font-mono text-slate-500">
                      Part: {report.topCauseActionPlan.parts[0].part_number}
                    </span>
                  )}
                  {showPartsCollapse ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </button>

              {showPartsCollapse && (
                <div className="p-4 border-t border-slate-100 bg-slate-50/50 space-y-3 text-xs">
                  <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-2xs text-amber-900 font-sans">
                    <strong>Notice:</strong> Supervisor & Quality Engineering sign-off is required before requisitioning parts under Rule §3.1 lockout.
                  </div>

                  {report.topCauseActionPlan.parts.map((p) => (
                    <div
                      key={p.part_number}
                      className="bg-white rounded-lg border border-slate-200 p-3 space-y-2 font-mono text-2xs"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <div>
                          <strong className="text-slate-900">{p.part_number}</strong>
                          <div className="text-slate-500 font-sans text-3xs">{p.description}</div>
                        </div>
                        <div className="text-right">
                          <strong className="text-slate-900">${p.unit_cost_usd.toFixed(2)}</strong>
                          <div className="text-3xs text-emerald-700 font-bold">
                            {p.in_stock_qty} in stock ({p.lead_time_days}-day lead)
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. Mandatory Compliance Gate Card - Hidden in Triage mode */}
          {isDiagnosed && report && !triageReport && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <span className="text-3xs font-mono font-bold uppercase tracking-wider text-slate-400 block">
                    MANDATORY COMPLIANCE GATE
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    Required Post-Repair Tests
                  </h3>
                </div>
                {(() => {
                  const tests =
                    report.matchingFaultTree?.postRepairTests ||
                    report.topCauseActionPlan.post_repair_tests ||
                    [];
                  const clearedCount = tests.filter((t) => complianceChecks[t]).length;
                  return (
                    <span
                      className={`text-2xs font-mono font-bold px-2 py-0.5 rounded ${
                        clearedCount === tests.length && tests.length > 0
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {clearedCount} / {tests.length} Cleared
                    </span>
                  );
                })()}
              </div>

              {/* Dynamic Verification Tiles strictly from matching fault tree */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  report.matchingFaultTree?.postRepairTests ||
                  report.topCauseActionPlan.post_repair_tests ||
                  []
                ).map((testItem, idx) => {
                  const isChecked = !!complianceChecks[testItem];
                  return (
                    <label
                      key={idx}
                      onClick={() =>
                        setComplianceChecks((prev) => ({
                          ...prev,
                          [testItem]: !prev[testItem],
                        }))
                      }
                      className={`p-3 rounded-lg border flex items-start gap-2.5 cursor-pointer transition-all ${
                        isChecked
                          ? 'bg-emerald-50/60 border-emerald-300'
                          : 'bg-slate-50/60 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <div className="text-2xs font-sans">
                        <div className="font-bold text-slate-900 leading-tight">
                          {testItem}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ========================================================
            COLUMN 3: BMET CONSULT (AI) (Right Column - 3.5 cols)
            ======================================================== */}
        <div className="lg:col-span-4 bg-slate-950 text-slate-100 rounded-xl border border-slate-800 shadow-lg flex flex-col h-[760px] overflow-hidden">
          {/* Header */}
          <div className="p-3.5 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-purple-500/20 border border-purple-500/40 text-purple-400 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-white">BMET Consult (AI)</h3>
                  <span className="px-1.5 py-0.2 rounded text-3xs font-mono font-bold uppercase bg-purple-900/60 text-purple-300 border border-purple-700/50">
                    ACTIVE
                  </span>
                </div>
                <div className="text-3xs text-slate-400 font-mono">
                  Alaris 8100 Diagnostic Model
                </div>
              </div>
            </div>

            <span className="flex items-center gap-1 text-3xs font-mono text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Grounded
            </span>
          </div>

          {/* AI Explanation Disclaimer Box */}
          <div className="mx-3.5 mt-3 p-2 rounded-lg bg-slate-900 border border-slate-800 text-3xs text-slate-400 flex items-center gap-2 shrink-0">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>AI explanation — cannot change the ranked result</span>
          </div>

          {/* Scoped Target Chip */}
          <div className="px-3.5 py-2 text-3xs font-mono text-slate-400 border-b border-slate-800/80 shrink-0">
            Target:{' '}
            <strong className="text-slate-200">
              {assetId && assetId !== 'not provided' ? assetId : 'Not Selected'}
            </strong>{' '}
            · Code: <strong className="text-slate-200">{errorCode}</strong> · FW:{' '}
            <strong className="text-slate-200">
              {assetId && assetId !== 'not provided' && currentAsset
                ? currentAsset.firmware_version
                : 'Not Selected'}
            </strong>
          </div>

          {/* Chat Messages Body - NO pre-written fake conversation */}
          <div className="flex-1 p-3.5 overflow-y-auto space-y-3 text-xs font-sans scrollbar-thin scrollbar-thumb-slate-800">
            {chatMessages.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-900/70 border border-slate-800/90 text-slate-300 text-2xs leading-relaxed space-y-2">
                <div className="font-semibold text-slate-200">
                  Fault Finder Consult Ready
                </div>
                <p>
                  Grounded in synthetic Alaris Pump Module 8100 datasets ({assets.length} modules, {repairs.length} work orders, 11 catalog parts, 679 PVT sessions, and synthetic service guide).
                </p>
                <p className="text-slate-400">
                  Ask questions regarding sensor drift limits, calibration tolerances, or why Rule §3.1 escalation is triggered.
                </p>
              </div>
            ) : (
              chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`space-y-1 ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}
                >
                  <div className="flex items-center gap-1.5 text-3xs font-mono text-slate-500">
                    <span>{msg.sender === 'user' ? 'Technician' : msg.isError ? 'Consult unavailable' : 'Consult Engine'}</span>
                    <span>{msg.timestamp}</span>
                  </div>

                  <div
                    className={`p-3 rounded-lg text-2xs leading-relaxed inline-block max-w-[95%] text-left ${
                      msg.sender === 'user'
                        ? 'whitespace-pre-line bg-purple-950/60 border border-purple-700 text-purple-100'
                        : msg.isError
                        ? 'bg-amber-950/60 border border-amber-600 text-amber-100'
                        : 'bg-slate-900 border border-slate-800 text-slate-200'
                    }`}
                  >
                    {msg.sender === 'user' ? msg.content : <ConsultMarkdown text={msg.content} />}
                  </div>
                </div>
              ))
            )}

            {isChatLoading && (
              <div className="flex items-center gap-2 p-3 bg-slate-900 rounded-lg text-2xs text-purple-300 font-mono">
                <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping"></span>
                <span>Reviewing synthetic service manual & CMMS history...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Suggested Queries */}
          <div className="p-3 border-t border-slate-800/80 bg-slate-900/40 space-y-1.5 shrink-0">
            <span className="text-3xs font-mono font-bold text-slate-500 uppercase tracking-wider block">
              SUGGESTED QUERIES:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() =>
                  handleChatSend("What's the patient-side occlusion limit?")
                }
                className="px-2 py-1 rounded text-3xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer text-left truncate max-w-[280px]"
              >
                "What's the patient-side occlusion limit?"
              </button>
              <button
                onClick={() =>
                  handleChatSend('Why was Escalation Rule §3.1 triggered for this module?')
                }
                className="px-2 py-1 rounded text-3xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer text-left truncate max-w-[280px]"
              >
                "Explain Rule §3.1 escalation rationale"
              </button>
            </div>
          </div>

          {/* Input Box */}
          <div className="p-3 border-t border-slate-800 bg-slate-900 shrink-0 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleChatSend();
                  }
                }}
                placeholder="Ask consult engine or quote manual section..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-md px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-purple-500"
              />
              <button
                onClick={() => handleChatSend()}
                disabled={isChatLoading || !chatInput.trim()}
                className="p-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white rounded-md transition-colors cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between text-3xs font-mono text-slate-500">
              <span>Ground truth: synthetic_tsm_v4</span>
              <span>Shift + Enter for newline</span>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Bench Evaluations Slide-over Drawer */}
      {showSavedCasesDrawer && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-200">
            {/* Header */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold">My Saved Bench Cases</h3>
                <span className="px-1.5 py-0.5 rounded text-3xs font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-700/50">
                  {userSavedCases.length}
                </span>
              </div>
              <button
                onClick={() => setShowSavedCasesDrawer(false)}
                className="text-slate-400 hover:text-white p-1 rounded transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {userSavedCases.length === 0 ? (
                <div className="text-center py-12 text-slate-500 space-y-2">
                  <Bookmark className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs">No saved cases found on your bench.</p>
                </div>
              ) : (
                userSavedCases.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-emerald-300 transition-all space-y-2 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <strong className="text-xs font-mono font-bold text-slate-900">
                          {c.assetId}
                        </strong>
                        <span className="text-3xs font-mono px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">
                          {c.errorCode}
                        </span>
                        {c.isEscalation && (
                          <span className="text-3xs font-mono px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                            Rule §3.1
                          </span>
                        )}
                      </div>
                      <span className="text-3xs font-mono text-slate-400">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {c.reportedProblem || 'No clinical note provided.'}
                    </p>

                    {c.topCause && (
                      <div className="text-3xs bg-white p-2 rounded border border-slate-200">
                        <span className="text-slate-400 uppercase font-mono block">Top cause</span>
                        <strong className="text-slate-800">{c.topCause}</strong>
                      </div>
                    )}

                    <div className="pt-2 flex items-center justify-between border-t border-slate-200/60">
                      <button
                        onClick={async () => {
                          if (user) {
                            try {
                              const { deleteDiagnosticCase } = await import('../services/userDataService.ts');
                              await deleteDiagnosticCase(user.uid, c.id);
                            } catch (e) {
                              console.error(e);
                            }
                          }
                        }}
                        className="text-3xs text-slate-400 hover:text-rose-600 font-mono transition-colors cursor-pointer"
                      >
                        Delete
                      </button>

                      <button
                        onClick={() => {
                          setAssetId(c.assetId);
                          setAssetSearch(c.assetId);
                          setErrorCode(c.errorCode || 'NONE');
                          setReportedProblem(c.reportedProblem || '');
                          setTechnicianNotes(c.technicianNotes || '');
                          setShowSavedCasesDrawer(false);
                          // Auto trigger diagnosis with loaded case
                          setTimeout(() => {
                            const isAssetValid = c.assetId && c.assetId !== 'not provided' && c.assetId.trim() !== '';
                            const matchedAsset = getAssetById(c.assetId);
                            const res = runDiagnosis({
                              model: '8100',
                              firmware: isAssetValid && matchedAsset ? matchedAsset.firmware_version : '9.14.0-sim',
                              errorCode: c.errorCode || 'NONE',
                              reportedProblem: c.reportedProblem || '',
                              assetId: isAssetValid ? c.assetId : 'not provided',
                              facility: isAssetValid && matchedAsset ? matchedAsset.facility : 'not provided',
                              technicianNotes: c.technicianNotes || '',
                            });
                            if ('isTriageMode' in res && res.isTriageMode) {
                              setTriageReport(res as TriageReport);
                              setReport(null);
                              setIsDiagnosed(true);
                            } else {
                              setReport(res as DiagnosticReport);
                              setTriageReport(null);
                              setIsDiagnosed(true);
                            }
                          }, 50);
                        }}
                        className="flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        <span>Load into Intake</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
