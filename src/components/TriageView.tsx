import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  Clock,
  Copy,
  HelpCircle,
  MessageSquare,
  RotateCcw,
  Square,
  Wrench,
} from 'lucide-react';
import { DiagnosticCaseInput, TriageReport } from '../types/index.ts';

interface TriageViewProps {
  triageData: TriageReport;
  onPromoteToDiagnosis: (updatedCase: DiagnosticCaseInput) => void;
}

export const TriageView: React.FC<TriageViewProps> = ({
  triageData,
  onPromoteToDiagnosis,
}) => {
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [discoveredSymptom, setDiscoveredSymptom] = useState<string>('');
  const [discoveredErrorCode, setDiscoveredErrorCode] = useState<string>('NONE');
  const [intakeNotes, setIntakeNotes] = useState<string>('');
  const [questionsCopied, setQuestionsCopied] = useState<boolean>(false);

  const toggleStep = (stepNumber: number) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [stepNumber]: !prev[stepNumber],
    }));
  };

  const handleCopyQuestions = () => {
    const text = `BMET CLINICAL INTAKE INQUIRY - PUMP ${triageData.assetId} (${triageData.model})\n` +
      `------------------------------------------------------------------------\n` +
      triageData.clinicalQuestions.map((q, idx) => `${idx + 1}. ${q}`).join('\n') +
      `\n\nPlease reply with details so Biomedical Engineering can proceed with diagnostic service.`;

    navigator.clipboard.writeText(text);
    setQuestionsCopied(true);
    setTimeout(() => setQuestionsCopied(false), 2000);
  };

  const handleProceedToDiagnosis = () => {
    const updatedCase: DiagnosticCaseInput = {
      model: triageData.model,
      firmware: triageData.firmware,
      errorCode: discoveredErrorCode,
      reportedProblem: discoveredSymptom || triageData.reportedProblem,
      assetId: triageData.assetId,
      technicianNotes: intakeNotes,
    };
    onPromoteToDiagnosis(updatedCase);
  };

  const allChecked = triageData.intakeChecklist.every((s) => completedSteps[s.step]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* 1. TRIAGE MODE BANNER */}
      <div className="bg-amber-950/70 border-2 border-amber-500 rounded-lg p-5 text-amber-100 shadow-sm">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="text-2xs font-mono font-bold uppercase tracking-wider text-amber-400">
              BMET Intake Protocol Triggered
            </span>
            <h1 className="text-lg font-bold text-white tracking-tight">
              {triageData.banner}
            </h1>
            <p className="text-xs text-amber-200/90 leading-relaxed font-mono">
              {triageData.caseRestatement}
            </p>
            <p className="text-xs text-amber-300/80 pt-1">
              The intake ticket lists no specific clinical symptom ("{triageData.reportedProblem}") and no error code ({triageData.errorCode}). Per BMET guidelines, routine repair steps and parts must NOT be assigned until intake verification is completed.
            </p>
          </div>
        </div>
      </div>

      {/* 2. INTAKE CHECKLIST */}
      <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-600" />
              <span>2. Rapid Intake Checklist (All under 10 minutes total)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Execute these 5 non-invasive checks at the bench to uncover hidden error codes or physical fractures.
            </p>
          </div>
          <span className="text-xs font-mono font-medium text-slate-600">
            {Object.values(completedSteps).filter(Boolean).length} of {triageData.intakeChecklist.length} completed
          </span>
        </div>

        <div className="space-y-2.5">
          {triageData.intakeChecklist.map((item) => {
            const isDone = !!completedSteps[item.step];
            return (
              <div
                key={item.step}
                onClick={() => toggleStep(item.step)}
                className={`p-3 rounded border transition-colors cursor-pointer flex items-start gap-3 text-xs ${
                  isDone
                    ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70 text-slate-800'
                }`}
              >
                <div className="mt-0.5 text-emerald-600 shrink-0">
                  {isDone ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      Step {item.step}: {item.title}
                    </span>
                    <span className="px-2 py-0.5 text-2xs font-mono bg-white border border-slate-200 rounded text-slate-600">
                      {item.timeEstimate}
                    </span>
                  </div>
                  <p className="text-slate-600 leading-normal">{item.instruction}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. MOST COMMON CAUSES FOR THIS MODEL WHEN NO ERROR CODE IS SHOWN */}
      <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            3. Most Common Causes for {triageData.model} (When Error Code is NONE)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Fleet failure distribution across work orders without an active error code, paired with immediate rule-in/rule-out checks:
          </p>
        </div>

        <div className="border border-slate-200 rounded overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 font-medium">
              <tr>
                <th className="p-2.5">Likely Root Cause</th>
                <th className="p-2.5 text-center">Likelihood</th>
                <th className="p-2.5">Quick Rule-In / Rule-Out Check</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {triageData.commonCausesWhenNone.map((c, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="p-2.5 font-semibold text-slate-900">
                    {c.root_cause}
                  </td>
                  <td className="p-2.5 text-center font-mono font-medium tabular-nums">
                    <span className="text-slate-900 font-bold">{c.percent}%</span>
                    <span className="text-slate-400 text-2xs ml-1">({c.count} WOs)</span>
                  </td>
                  <td className="p-2.5 text-slate-700 bg-slate-50/50">
                    <span className="font-medium text-emerald-800">Check:</span> {c.quickCheck}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. QUESTIONS TO SEND TO CLINICAL UNIT */}
      <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-sky-600" />
            <span>4. Inquiries for Clinical Nursing Unit</span>
          </h2>
          <button
            onClick={handleCopyQuestions}
            className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-300 flex items-center gap-1.5 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{questionsCopied ? 'Copied Inquiry Text!' : 'Copy Inquiry for Email / Ticket'}</span>
          </button>
        </div>

        <p className="text-xs text-slate-600">
          Send these 3 targeted questions back to the charge nurse or clinical department to establish operating context:
        </p>

        <div className="space-y-2">
          {triageData.clinicalQuestions.map((q, idx) => (
            <div key={idx} className="p-2.5 bg-sky-50/60 rounded border border-sky-200 text-xs flex items-start gap-2.5">
              <span className="font-mono font-bold text-sky-800 shrink-0">Q{idx + 1}.</span>
              <span className="text-slate-800 font-medium">{q}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 5. RE-RUN FAULT FINDER INSTRUCTION & PROMOTION WORKBENCH */}
      <div className="bg-slate-900 text-white p-5 rounded-lg border border-slate-800 shadow-sm space-y-4">
        <div>
          <span className="text-2xs font-mono font-bold uppercase tracking-wider text-emerald-400">
            Intake Completion & Diagnostic Hand-Off
          </span>
          <h2 className="text-base font-bold text-white mt-1">
            5. Re-run Fault Finder with the error code or specific symptom once intake is complete.
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Did your intake tests or nursing response reveal a specific symptom or active error code? Enter findings below to generate the full diagnostic sequence and parts plan:
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div>
            <label className="block text-2xs font-mono uppercase text-slate-400 mb-1">
              Discovered Error Code
            </label>
            <select
              value={discoveredErrorCode}
              onChange={(e) => setDiscoveredErrorCode(e.target.value)}
              className="w-full text-xs font-mono bg-slate-800 border border-slate-700 rounded p-2 text-white focus:outline-emerald-500"
            >
              <option value="NONE">NONE — Still no error code</option>
              <option value="E-101">E-101 · Upstream occlusion</option>
              <option value="E-102">E-102 · Downstream occlusion</option>
              <option value="E-103">E-103 · Pressure sensor out of range</option>
              <option value="E-201">E-201 · Flow / delivery error</option>
              <option value="E-202">E-202 · Motor stall</option>
              <option value="E-301">E-301 · Door open (LVP-X1)</option>
              <option value="E-401">E-401 · Plunger not detected (SYR-X1)</option>
              <option value="E-402">E-402 · Syringe size not recognized (SYR-X1)</option>
              <option value="E-501">E-501 · Key stuck / keypad fault</option>
              <option value="E-601">E-601 · Wireless / EMR communication lost</option>
              <option value="E-602">E-602 · Certificate / authentication error</option>
              <option value="E-701">E-701 · Battery fault</option>
            </select>
          </div>

          <div>
            <label className="block text-2xs font-mono uppercase text-slate-400 mb-1">
              Specific Symptom Discovered
            </label>
            <input
              type="text"
              value={discoveredSymptom}
              onChange={(e) => setDiscoveredSymptom(e.target.value)}
              placeholder="e.g. cracked rear case half, door opens under thumb pressure, nuisance occlusion alarm..."
              className="w-full text-xs bg-slate-800 border border-slate-700 rounded p-2 text-white focus:outline-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-2xs font-mono uppercase text-slate-400 mb-1">
            Intake Findings Notes
          </label>
          <input
            type="text"
            value={intakeNotes}
            onChange={(e) => setIntakeNotes(e.target.value)}
            placeholder="e.g. Visual inspection passed, POST displays E-102 at 7.2 psi..."
            className="w-full text-xs bg-slate-800 border border-slate-700 rounded p-2 text-white focus:outline-emerald-500"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={handleProceedToDiagnosis}
            className="px-4 py-2 text-xs font-bold text-slate-900 bg-emerald-400 hover:bg-emerald-300 rounded transition-colors flex items-center gap-2 shadow-sm"
          >
            <span>Proceed to Full Diagnosis</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
