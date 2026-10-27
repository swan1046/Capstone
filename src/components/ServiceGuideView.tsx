import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileText,
  Search,
  ShieldCheck,
  Sliders,
  Wrench,
} from 'lucide-react';
import {
  FAULT_TREES,
  GENERAL_SAFETY_RULES,
  GUIDE_SPECS,
} from '../data/troubleshootingGuide.ts';

export const ServiceGuideView: React.FC = () => {
  const [search, setSearch] = useState<string>('');
  const [expandedTrees, setExpandedTrees] = useState<Record<string, boolean>>({
    '4.1': true,
    '4.2': true,
    '4.3': false,
    '4.4': false,
    '4.5': false,
    '4.6': false,
    '4.7': false,
    '4.8': false,
    '4.9': false,
    '4.10': false,
  });

  const toggleTree = (id: string) => {
    setExpandedTrees((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredTrees = FAULT_TREES.filter((tree) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const matchesTitle = tree.title.toLowerCase().includes(q);
    const matchesSymptoms = tree.symptoms.some((s) => s.toLowerCase().includes(q));
    const matchesSteps = tree.steps.some((s) => s.action.toLowerCase().includes(q));
    return matchesTitle || matchesSymptoms || matchesSteps;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 font-sans">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          BMET Service Guide & Fault Tree Manual
        </h1>
        <p className="text-xs text-slate-600 mt-0.5">
          Standard Operating Procedures, tolerance thresholds, and post-repair protocols for LVP-X1 and SYR-X1
        </p>
      </div>

      {/* Synthetic Prototype Notice */}
      <div className="p-3 bg-slate-100 rounded-lg border border-slate-200 text-xs text-slate-700">
        <span className="font-bold text-slate-900">SYNTHETIC DATA NOTICE:</span> The device models, specifications, error codes, part numbers, and procedures in this document are fictional for a prototype and do not come from any real manufacturer. Do not use to service real medical equipment.
      </div>

      {/* Section 2: Specifications Table */}
      <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <Sliders className="w-4 h-4 text-emerald-600" />
          <span>Testing Specifications & Critical Tolerances</span>
        </h2>

        <div className="border border-slate-200 rounded overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 font-medium">
              <tr>
                <th className="p-2.5">Performance Test</th>
                <th className="p-2.5">LVP-X1 Spec (Linear Peristaltic)</th>
                <th className="p-2.5">SYR-X1 Spec (Syringe Driver)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono">
              {GUIDE_SPECS.map((s, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="p-2.5 font-sans font-semibold text-slate-900">
                    {s.test}
                  </td>
                  <td className="p-2.5 text-slate-800 font-medium">
                    {s.lvp_spec}
                  </td>
                  <td className="p-2.5 text-slate-800 font-medium">
                    {s.syr_spec}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 3: General BMET Rules */}
      <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>General Rules of Engagement</span>
        </h2>

        <div className="space-y-2">
          {GENERAL_SAFETY_RULES.map((rule, idx) => (
            <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-800">
              <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-mono text-2xs font-bold shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <p className="leading-relaxed">{rule}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Section 4: Fault Trees Search & Accordion */}
      <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Wrench className="w-4 h-4 text-emerald-600" />
            <span>Section 4: Diagnostic Fault Trees (4.1 to 4.10)</span>
          </h2>
          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search fault trees or symptoms..."
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded pl-8 pr-2.5 py-1.5 text-slate-900 focus:outline-emerald-500"
            />
          </div>
        </div>

        <div className="space-y-3">
          {filteredTrees.map((tree) => {
            const isExpanded = !!expandedTrees[tree.id];

            return (
              <div
                key={tree.id}
                className="border border-slate-200 rounded-lg overflow-hidden transition-colors"
              >
                {/* Header */}
                <button
                  type="button"
                  onClick={() => toggleTree(tree.id)}
                  className="w-full p-3 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <span className="font-mono text-xs font-bold text-emerald-800">
                      § {tree.id}
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      {tree.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {tree.applicableModels.map((m) => (
                      <span
                        key={m}
                        className="px-1.5 py-0.5 text-2xs font-mono font-medium bg-white text-slate-700 border border-slate-200 rounded"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </button>

                {/* Body */}
                {isExpanded && (
                  <div className="p-4 bg-white border-t border-slate-200 text-xs space-y-4">
                    {/* Symptoms handled */}
                    <div>
                      <span className="text-2xs font-mono uppercase tracking-wider text-slate-500 block mb-1">
                        Applicable Symptoms & Alarms:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {tree.symptoms.map((sym, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 text-2xs rounded bg-slate-100 text-slate-800 font-mono"
                          >
                            {sym}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Step-by-step procedure */}
                    <div>
                      <span className="text-2xs font-mono uppercase tracking-wider text-slate-500 block mb-1.5">
                        Diagnostic Steps & Decision Points:
                      </span>
                      <div className="space-y-2">
                        {tree.steps.map((st) => (
                          <div
                            key={st.order}
                            className="p-2.5 bg-slate-50 rounded border border-slate-200 space-y-1"
                          >
                            <div className="flex items-start gap-2">
                              <span className="font-mono text-xs font-bold text-emerald-700 shrink-0">
                                {st.order}.
                              </span>
                              <p className="text-slate-900 font-medium leading-normal">
                                {st.action}
                              </p>
                            </div>
                            {st.decisionCriteria && (
                              <p className="text-slate-600 text-xs pl-5 border-l-2 border-emerald-400 ml-1 mt-1">
                                <strong className="text-slate-800">Criteria:</strong> {st.decisionCriteria}
                              </p>
                            )}
                            {st.partNeeded && (
                              <div className="text-2xs font-mono text-emerald-800 bg-white p-1 rounded border border-slate-200 ml-5 inline-block">
                                Catalog Part: {st.partNeeded}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Required Post-Repair Tests */}
                    <div className="pt-2 border-t border-slate-200">
                      <span className="text-2xs font-mono uppercase tracking-wider text-slate-500 block mb-1">
                        Mandatory Post-Repair & Calibration Tests:
                      </span>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {tree.postRepairTests.map((t, idx) => (
                          <li key={idx} className="flex items-center gap-1.5 text-slate-800 text-xs font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{t}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
