import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Layers,
  Package,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  FAULT_TREES,
  GENERAL_SAFETY_RULES,
  GUIDE_SPECS,
  CALIBRATION_RULE,
  FaultTreeSection,
} from '../data/troubleshootingGuide.ts';

interface ServiceGuideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialSectionId?: string;
}

export const ServiceGuideDrawer: React.FC<ServiceGuideDrawerProps> = ({
  isOpen,
  onClose,
  initialSectionId = '4.1',
}) => {
  const [selectedTab, setSelectedTab] = useState<string>(initialSectionId || '4.1');

  // Sync selected tab with initialSectionId when drawer opens
  useEffect(() => {
    if (initialSectionId) {
      setSelectedTab(initialSectionId);
    }
  }, [initialSectionId, isOpen]);

  // Handle ESC key to close drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentFaultTree = FAULT_TREES.find((ft) => ft.id === selectedTab);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Dimmed Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Right Drawer Container */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div className="w-screen max-w-2xl bg-slate-900 border-l border-slate-800 text-slate-100 flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
          {/* Drawer Header */}
          <div className="px-5 py-4 border-b border-slate-800 flex items-start justify-between gap-4 bg-slate-950/70 shrink-0">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span className="text-2xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                  Synthetic Technical Stand-in
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-2xs font-mono text-slate-400">
                  Alaris Pump Module (8100)
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-emerald-400" />
                <span>Service Guide (synthetic)</span>
              </h2>
              <p className="text-xs text-slate-400">
                Performance verification limits, safety rules, and fault trees 4.1–4.7
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close drawer (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Strip / Pills */}
          <div className="px-5 py-2.5 border-b border-slate-800 bg-slate-900/90 overflow-x-auto flex items-center gap-1.5 scrollbar-none shrink-0 text-xs">
            <button
              type="button"
              onClick={() => setSelectedTab('limits')}
              className={`px-3 py-1.5 rounded font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedTab === 'limits'
                  ? 'bg-emerald-600 text-white font-semibold shadow-xs'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              PVT Limits
            </button>

            <button
              type="button"
              onClick={() => setSelectedTab('rules')}
              className={`px-3 py-1.5 rounded font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedTab === 'rules'
                  ? 'bg-emerald-600 text-white font-semibold shadow-xs'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              General Rules
            </button>

            <span className="text-slate-700 mx-1">|</span>

            {FAULT_TREES.map((ft) => (
              <button
                key={ft.id}
                type="button"
                onClick={() => setSelectedTab(ft.id)}
                className={`px-2.5 py-1.5 rounded font-mono text-2xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedTab === ft.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
                title={ft.title}
              >
                §{ft.id}
              </button>
            ))}
          </div>

          {/* Drawer Body (Scrollable) */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs text-slate-200">
            {/* View 1: PVT Limits Table */}
            {selectedTab === 'limits' && (
              <div className="space-y-4">
                <div className="border border-slate-800 rounded-lg p-3.5 bg-slate-950/60 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Performance Verification (PVT) Limits</span>
                  </h3>
                  <p className="text-xs text-slate-400 leading-normal">
                    Synthetic placeholders representing OEM technical service manual tolerances for the Alaris Pump Module (Model 8100).
                  </p>
                </div>

                <div className="border border-slate-800 rounded-lg overflow-hidden bg-slate-950/40">
                  <table className="w-full text-left">
                    <thead className="bg-slate-800/90 text-slate-300 text-2xs uppercase font-mono tracking-wider">
                      <tr>
                        <th className="p-3">Test Procedure</th>
                        <th className="p-3">Specification / Tolerance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80 text-xs font-mono">
                      {GUIDE_SPECS.map((spec, i) => (
                        <tr key={i} className="hover:bg-slate-800/40 transition-colors">
                          <td className="p-3 font-sans font-medium text-white">{spec.test}</td>
                          <td className="p-3 text-emerald-300 font-semibold">{spec.spec}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Calibration Rule Callout */}
                <div className="p-3.5 bg-amber-950/40 border border-amber-600/60 rounded-lg text-amber-200 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-amber-300 text-xs">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>ASM-Style Calibration Rule</span>
                  </div>
                  <p className="text-xs leading-relaxed text-amber-100">{CALIBRATION_RULE}</p>
                </div>
              </div>
            )}

            {/* View 2: General Safety Rules */}
            {selectedTab === 'rules' && (
              <div className="space-y-4">
                <div className="border border-slate-800 rounded-lg p-3.5 bg-slate-950/60 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" />
                    <span>General Biomedical Safety & Escalation Rules</span>
                  </h3>
                  <p className="text-xs text-slate-400 leading-normal">
                    Mandatory clinical engineering directives governing pump module maintenance, triage, repeat failure thresholds, and adverse events.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {GENERAL_SAFETY_RULES.map((rule, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-950/70 border border-slate-800 rounded-lg flex items-start gap-3"
                    >
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-mono text-2xs font-bold shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="text-xs text-slate-200 leading-relaxed font-sans">{rule}</p>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 bg-slate-950/90 border border-slate-800 rounded-lg text-2xs text-slate-400 space-y-1 font-mono">
                  <span className="font-bold text-slate-300 uppercase">Subsystem Mapping Note:</span>
                  <p>
                    Door, bezel, and door latch repairs count toward the "Pressure / Occlusion" subsystem for 12-month escalation tracking.
                  </p>
                </div>
              </div>
            )}

            {/* View 3: Fault Tree (4.1 to 4.7) */}
            {currentFaultTree && (
              <div className="space-y-4">
                {/* Fault Tree Header */}
                <div className="border border-slate-800 rounded-lg p-4 bg-slate-950/70 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/80 px-2 py-0.5 rounded">
                      Section {currentFaultTree.id}
                    </span>
                    <span className="text-2xs font-mono text-slate-400">
                      Model {currentFaultTree.applicableModels.join(', ')}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white leading-snug">
                    {currentFaultTree.title}
                  </h3>

                  {/* Associated Symptoms */}
                  <div className="pt-2 border-t border-slate-900">
                    <span className="text-2xs uppercase tracking-wider text-slate-400 font-mono block mb-1">
                      Matched Symptoms / Event Codes:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {currentFaultTree.symptoms.map((sym, sIdx) => (
                        <span
                          key={sIdx}
                          className="px-2 py-0.5 text-2xs font-mono bg-slate-800 text-slate-200 rounded border border-slate-700"
                        >
                          {sym}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Ordered Diagnostic Steps */}
                <div className="space-y-2.5">
                  <span className="text-2xs font-bold uppercase tracking-wider text-slate-400 font-mono block">
                    Diagnostic Decision Flow (Cheapest/Fastest First):
                  </span>

                  {currentFaultTree.steps.map((st) => (
                    <div
                      key={st.order}
                      className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-lg space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-slate-800 text-emerald-400 flex items-center justify-center font-mono text-2xs font-bold shrink-0">
                            {st.order}
                          </span>
                          <span className="font-semibold text-white text-xs">
                            Step {st.order} Action
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {st.partNeeded && (
                            <span className="px-2 py-0.5 text-2xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded flex items-center gap-1">
                              <Package className="w-3 h-3 text-amber-400" />
                              <span>{st.partNeeded}</span>
                            </span>
                          )}
                          {st.calibrationNeeded && (
                            <span className="px-2 py-0.5 text-2xs font-mono font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40 rounded flex items-center gap-1">
                              <Wrench className="w-3 h-3 text-sky-400" />
                              <span>{st.calibrationNeeded}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-slate-200 leading-normal pl-7 font-sans">
                        {st.action}
                      </p>

                      {st.decisionCriteria && (
                        <div className="ml-7 p-2 rounded bg-slate-900 border border-slate-800 text-2xs font-mono text-emerald-300">
                          <strong className="text-slate-400 font-sans uppercase text-3xs block mb-0.5">
                            Decision Criteria:
                          </strong>
                          {st.decisionCriteria}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Post-Repair Tests */}
                {currentFaultTree.postRepairTests.length > 0 && (
                  <div className="p-3.5 bg-slate-950/50 border border-slate-800 rounded-lg space-y-2">
                    <span className="text-2xs font-bold uppercase tracking-wider text-emerald-400 font-mono flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Required Post-Repair Tests:</span>
                    </span>
                    <ul className="space-y-1 pl-1">
                      {currentFaultTree.postRepairTests.map((test, tIdx) => (
                        <li key={tIdx} className="flex items-center gap-2 text-xs text-slate-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
                          <span>{test}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Drawer Footer */}
          <div className="px-5 py-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-2xs font-mono text-slate-500 shrink-0">
            <span>Ground truth: troubleshooting_guide.md</span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-sans text-xs font-medium transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
