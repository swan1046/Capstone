import React, { useState, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Eye,
  FileText,
  Info,
  Layers,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  OEM_MANUAL_METADATA,
  OEM_MANUAL_SECTIONS,
  OEM_EXPLODED_DIAGRAMS,
  ExplodedDiagram,
  DiagramCallout,
  ManualSection,
} from '../data/oemServiceManual.ts';
import {
  FAULT_TREES,
  GENERAL_SAFETY_RULES,
  GUIDE_SPECS,
} from '../data/troubleshootingGuide.ts';
import { DeviceModel } from '../types/index.ts';

interface ServiceGuideViewProps {
  initialTarget?: {
    sectionId?: string;
    diagramId?: string;
    page?: number;
  } | null;
  onClearTarget?: () => void;
  onSelectCasePreset?: (preset: any) => void;
}

export const ServiceGuideView: React.FC<ServiceGuideViewProps> = ({
  initialTarget,
  onClearTarget,
}) => {
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [modelFilter, setModelFilter] = useState<'ALL' | DeviceModel | 'UNIVERSAL'>('ALL');
  const [selectedDiagramId, setSelectedDiagramId] = useState<string>('diagram-6-1');
  const [activeCallout, setActiveCallout] = useState<DiagramCallout | null>(null);
  const [activeTabMode, setActiveTabMode] = useState<'SECTIONS' | 'DIAGRAMS' | 'SPECS' | 'SAFETY'>('SECTIONS');

  // Accordion open states
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    '4.2': true,
    '5.2': true,
  });

  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Handle deep-link targeting from Diagnostic Engine or Consult
  useEffect(() => {
    if (initialTarget) {
      if (initialTarget.diagramId) {
        setActiveTabMode('DIAGRAMS');
        setSelectedDiagramId(initialTarget.diagramId);
      } else if (initialTarget.sectionId) {
        setActiveTabMode('SECTIONS');
        setExpandedSections((prev) => ({
          ...prev,
          [initialTarget.sectionId!]: true,
        }));
        // Scroll into view
        setTimeout(() => {
          const el = sectionRefs.current[initialTarget.sectionId!];
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 150);
      }
      if (onClearTarget) {
        onClearTarget();
      }
    }
  }, [initialTarget]);

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const currentDiagram = OEM_EXPLODED_DIAGRAMS.find((d) => d.id === selectedDiagramId) || OEM_EXPLODED_DIAGRAMS[0];

  // Filter sections
  const filteredSections = OEM_MANUAL_SECTIONS.filter((sec) => {
    // Model filter
    if (modelFilter !== 'ALL' && sec.device_model !== 'UNIVERSAL' && sec.device_model !== modelFilter) {
      return false;
    }
    // Category filter
    if (selectedCategory !== 'ALL' && sec.category !== selectedCategory) {
      return false;
    }
    // Search query
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const matchTitle = sec.title.toLowerCase().includes(q);
    const matchNumber = sec.section_number.toLowerCase().includes(q);
    const matchSummary = sec.summary.toLowerCase().includes(q);
    const matchCodes = sec.applicable_codes?.some((c) => c.toLowerCase().includes(q));
    const matchParts = sec.applicable_parts?.some((p) => p.toLowerCase().includes(q));
    const matchTools = sec.required_tools?.some((t) => t.toLowerCase().includes(q));
    const matchSteps = sec.disassembly_steps?.some((s) => s.instruction.toLowerCase().includes(q));
    return matchTitle || matchNumber || matchSummary || matchCodes || matchParts || matchTools || matchSteps;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 font-sans">
      {/* OEM Manual Master Header */}
      <div className="bg-slate-900 text-white rounded-xl p-6 border border-slate-800 shadow-sm relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-2xs font-mono font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {OEM_MANUAL_METADATA.document_id}
              </span>
              <span className="px-2 py-0.5 rounded text-2xs font-mono bg-slate-800 text-slate-300 border border-slate-700">
                {OEM_MANUAL_METADATA.revision}
              </span>
              <span className="px-2 py-0.5 rounded text-2xs font-sans text-slate-400">
                Total Pages: {OEM_MANUAL_METADATA.total_pages}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
              <BookOpen className="w-6 h-6 text-emerald-400 shrink-0" />
              <span>{OEM_MANUAL_METADATA.title}</span>
            </h1>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              Standardized OEM technical service reference for biomedical equipment technicians (BMETs). Directs biomes to the exact section, page, disassembly procedures, torque specifications, and interactive exploded diagrams for LVP-X1 and SYR-X1 infusion modules.
            </p>
          </div>

          <div className="shrink-0 bg-slate-950/70 p-3 rounded-lg border border-slate-800 text-xs font-mono text-slate-300 space-y-1 self-start md:self-auto">
            <div className="text-2xs text-slate-400 uppercase tracking-wider font-semibold">Standard Reference:</div>
            <div className="text-emerald-400 font-bold">{OEM_MANUAL_METADATA.standard}</div>
            <div className="text-2xs text-slate-400">Effective: {OEM_MANUAL_METADATA.effective_date}</div>
          </div>
        </div>
      </div>

      {/* Navigation Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => setActiveTabMode('SECTIONS')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTabMode === 'SECTIONS'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Manual Sections & Procedures</span>
          </button>
          <button
            onClick={() => setActiveTabMode('DIAGRAMS')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTabMode === 'DIAGRAMS'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-emerald-500" />
            <span>Illustrated Parts Breakdown (Exploded Diagrams)</span>
          </button>
          <button
            onClick={() => setActiveTabMode('SPECS')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTabMode === 'SPECS'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Tolerances & Specs Table</span>
          </button>
          <button
            onClick={() => setActiveTabMode('SAFETY')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTabMode === 'SAFETY'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Safety Rules & Warnings</span>
          </button>
        </div>

        {/* Model Filter Pills */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md text-xs font-medium">
          <span className="text-2xs font-semibold text-slate-500 px-1.5">Model:</span>
          {(['ALL', 'LVP-X1', 'SYR-X1'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setModelFilter(m)}
              className={`px-2 py-0.5 rounded text-xs transition-colors ${
                modelFilter === m ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* MODE 1: MANUAL SECTIONS & DISASSEMBLY PROCEDURES */}
      {activeTabMode === 'SECTIONS' && (
        <div className="space-y-4">
          {/* Section Category Bar & Search */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1 overflow-x-auto text-xs py-1">
                {[
                  { id: 'ALL', label: 'All Sections' },
                  { id: 'Troubleshooting', label: '§4 Troubleshooting' },
                  { id: 'Disassembly', label: '§5 Disassembly' },
                  { id: 'PVT', label: '§3 PVT Protocols' },
                  { id: 'Calibration', label: '§7 Calibration' },
                  { id: 'Schematics', label: '§8 Schematics' },
                  { id: 'Fasteners', label: 'Appendix A: Torque' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-2.5 py-1 rounded text-xs whitespace-nowrap transition-colors ${
                      selectedCategory === cat.id
                        ? 'bg-emerald-700 text-white font-semibold'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="relative sm:w-72 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search section, error code, part #, torque..."
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md pl-8 pr-2.5 py-1.5 text-slate-900 focus:outline-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Section Cards */}
          <div className="space-y-3">
            {filteredSections.map((sec) => {
              const isExpanded = !!expandedSections[sec.id];

              return (
                <div
                  key={sec.id}
                  ref={(el) => {
                    sectionRefs.current[sec.id] = el;
                  }}
                  className={`border rounded-lg overflow-hidden transition-all duration-200 ${
                    isExpanded ? 'border-slate-300 shadow-xs' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Section Bar Header */}
                  <div
                    onClick={() => toggleSection(sec.id)}
                    className="p-3.5 bg-slate-50/80 hover:bg-slate-100 cursor-pointer flex items-center justify-between text-left transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <button type="button" className="text-slate-500 hover:text-slate-800">
                        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </button>
                      <span className="font-mono text-xs font-bold text-emerald-800 shrink-0">
                        {sec.section_number}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{sec.title}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-2xs font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {sec.page_range}
                      </span>
                      <span className="text-2xs font-semibold px-2 py-0.5 rounded bg-slate-200/80 text-slate-700">
                        {sec.device_model}
                      </span>
                    </div>
                  </div>

                  {/* Section Expanded Details */}
                  {isExpanded && (
                    <div className="p-5 bg-white border-t border-slate-200 space-y-4 text-xs">
                      <p className="text-slate-700 leading-relaxed font-normal">{sec.summary}</p>

                      {/* Required Tools & Torque Specs Callout Bar */}
                      {(sec.required_tools || sec.torque_specs) && (
                        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-3 text-2xs">
                          {sec.required_tools && (
                            <div>
                              <strong className="text-slate-900 block font-semibold mb-1 uppercase tracking-wider">
                                Required Service Tools:
                              </strong>
                              <ul className="list-disc list-inside space-y-0.5 text-slate-700 font-mono">
                                {sec.required_tools.map((t, idx) => (
                                  <li key={idx}>{t}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {sec.torque_specs && (
                            <div>
                              <strong className="text-slate-900 block font-semibold mb-1 uppercase tracking-wider">
                                Fastener Torque Specifications:
                              </strong>
                              <div className="font-mono text-emerald-900 bg-emerald-50 p-2 rounded border border-emerald-200 font-medium">
                                🔧 {sec.torque_specs}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Disassembly Step-by-Step Procedure */}
                      {sec.disassembly_steps && sec.disassembly_steps.length > 0 && (
                        <div className="space-y-2.5">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                            <Wrench className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Step-by-Step Disassembly & Component Replacement:</span>
                          </h4>
                          <div className="space-y-2">
                            {sec.disassembly_steps.map((st) => (
                              <div
                                key={st.step_number}
                                className="p-2.5 bg-slate-50 rounded border border-slate-200 text-xs space-y-1"
                              >
                                <div className="flex items-start gap-2">
                                  <span className="w-4 h-4 rounded-full bg-slate-900 text-white font-mono text-2xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                    {st.step_number}
                                  </span>
                                  <div className="space-y-1 flex-1">
                                    <p className="text-slate-900 leading-normal">{st.instruction}</p>
                                    {st.tool && (
                                      <div className="text-2xs font-mono text-slate-600 inline-block bg-white px-2 py-0.5 rounded border border-slate-200 mr-2">
                                        Tool: {st.tool}
                                      </div>
                                    )}
                                    {st.torque && (
                                      <div className="text-2xs font-mono text-emerald-800 inline-block bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mr-2 font-medium">
                                        Torque: {st.torque}
                                      </div>
                                    )}
                                    {st.diagram_callout && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActiveTabMode('DIAGRAMS');
                                          if (sec.diagram_id) setSelectedDiagramId(sec.diagram_id);
                                        }}
                                        className="text-2xs font-mono text-blue-700 underline inline-block"
                                      >
                                        View Exploded Diagram Callout #{st.diagram_callout}
                                      </button>
                                    )}
                                    {st.warning && (
                                      <div className="p-2 bg-red-50 text-red-900 text-2xs rounded border border-red-200 font-medium flex items-start gap-1.5 mt-1">
                                        <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                                        <span>
                                          <strong>WARNING:</strong> {st.warning}
                                        </span>
                                      </div>
                                    )}
                                    {st.caution && (
                                      <div className="p-2 bg-amber-50 text-amber-900 text-2xs rounded border border-amber-200 font-medium flex items-start gap-1.5 mt-1">
                                        <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                                        <span>
                                          <strong>CAUTION:</strong> {st.caution}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Performance Verification Protocol */}
                      {sec.verification_protocol && (
                        <div className="p-3 bg-emerald-50/60 rounded-lg border border-emerald-200 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                              <span>PVT Verification Protocol: {sec.verification_protocol.test_name}</span>
                            </span>
                            <span className="font-mono text-2xs text-emerald-800">
                              Page {sec.verification_protocol.page}
                            </span>
                          </div>
                          <div className="font-mono text-2xs text-slate-800 bg-white p-2 rounded border border-emerald-200 space-y-1">
                            <div>
                              <strong>Spec Tolerance:</strong> {sec.verification_protocol.spec_tolerance}
                            </div>
                            <div>
                              <strong>Pass Criteria:</strong> {sec.verification_protocol.pass_criteria}
                            </div>
                            <div>
                              <strong>Test Equipment:</strong> {sec.verification_protocol.test_equipment.join(', ')}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Diagram Cross-Reference Link */}
                      {sec.diagram_id && (
                        <div className="pt-2 flex items-center justify-between text-2xs border-t border-slate-100">
                          <span className="text-slate-500">Related Exploded Diagram in Section 6:</span>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTabMode('DIAGRAMS');
                              setSelectedDiagramId(sec.diagram_id!);
                            }}
                            className="text-emerald-700 font-semibold hover:underline flex items-center gap-1"
                          >
                            <span>Open Diagram in Section 6</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 2: ILLUSTRATED PARTS BREAKDOWN & INTERACTIVE EXPLODED DIAGRAMS */}
      {activeTabMode === 'DIAGRAMS' && (
        <div className="space-y-4">
          {/* Diagram Selector Bar */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              {OEM_EXPLODED_DIAGRAMS.map((diag) => (
                <button
                  key={diag.id}
                  onClick={() => {
                    setSelectedDiagramId(diag.id);
                    setActiveCallout(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedDiagramId === diag.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {diag.figure}: {diag.title} (p. {diag.page})
                </button>
              ))}
            </div>
            <span className="text-2xs font-mono text-slate-500">
              Manual Section 6: Illustrated Parts Breakdown
            </span>
          </div>

          {/* Interactive Diagram Canvas & Callout Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Interactive SVG Diagram Box (8 cols on lg) */}
            <div className="lg:col-span-8 bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-mono">
                    {currentDiagram.figure} · {currentDiagram.title}
                  </h3>
                  <p className="text-2xs text-slate-500 mt-0.5">{currentDiagram.description}</p>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                  Page {currentDiagram.page}
                </span>
              </div>

              {/* Technical Drawing SVG Canvas */}
              <div className="relative w-full aspect-16/10 bg-slate-950 rounded-lg border border-slate-800 overflow-hidden flex items-center justify-center p-4">
                {/* Vector Technical Blueprint Background */}
                <svg
                  viewBox="0 0 800 500"
                  className="w-full h-full text-slate-700 select-none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />

                  {/* Figure Specific Schematics */}
                  {selectedDiagramId === 'diagram-6-1' && (
                    <g stroke="rgba(16, 185, 129, 0.4)" strokeWidth="1.5" fill="none">
                      {/* LVP Casing Outer Boundary */}
                      <rect x="180" y="50" width="440" height="400" rx="20" stroke="#334155" strokeWidth="2" fill="rgba(15, 23, 42, 0.6)" />
                      {/* Pumping Channel Recess */}
                      <rect x="300" y="100" width="160" height="300" rx="8" stroke="#059669" strokeWidth="2" fill="rgba(6, 78, 59, 0.2)" />
                      {/* Peristaltic Fingers */}
                      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                        <rect
                          key={i}
                          x="320"
                          y={130 + i * 30}
                          width="120"
                          height="18"
                          rx="3"
                          fill="rgba(52, 211, 153, 0.2)"
                          stroke="#10b981"
                        />
                      ))}
                      {/* Upstream Sensor Area */}
                      <circle cx="380" cy="80" r="24" stroke="#38bdf8" strokeWidth="2" fill="rgba(14, 165, 233, 0.2)" />
                      {/* Downstream Sensor Area */}
                      <circle cx="380" cy="420" r="24" stroke="#38bdf8" strokeWidth="2" fill="rgba(14, 165, 233, 0.2)" />
                      {/* Door Latch Catch & Pawl */}
                      <path d="M 580 120 L 640 120 L 640 180 L 580 160 Z" stroke="#f59e0b" strokeWidth="2" fill="rgba(245, 158, 11, 0.2)" />
                      {/* Hinge Pivot Assembly */}
                      <rect x="220" y="320" width="30" height="70" rx="4" stroke="#94a3b8" fill="rgba(148, 163, 184, 0.2)" />
                      {/* Stepper Motor Drive */}
                      <circle cx="160" cy="380" r="45" stroke="#a855f7" strokeWidth="2" fill="rgba(168, 85, 247, 0.15)" />
                    </g>
                  )}

                  {selectedDiagramId === 'diagram-6-2' && (
                    <g stroke="rgba(16, 185, 129, 0.4)" strokeWidth="1.5" fill="none">
                      {/* Syringe Cradle Platform */}
                      <rect x="150" y="80" width="500" height="340" rx="16" stroke="#334155" strokeWidth="2" fill="rgba(15, 23, 42, 0.6)" />
                      {/* Lead Screw Shaft */}
                      <line x1="200" y1="250" x2="600" y2="250" stroke="#94a3b8" strokeWidth="6" strokeDasharray="4 2" />
                      {/* Driver Head Carriage */}
                      <rect x="460" y="140" width="120" height="220" rx="10" stroke="#f59e0b" strokeWidth="2" fill="rgba(245, 158, 11, 0.25)" />
                      {/* Plunger Detection Flange Slot */}
                      <rect x="540" y="160" width="30" height="80" rx="4" stroke="#ef4444" strokeWidth="2" fill="rgba(239, 68, 68, 0.3)" />
                      {/* Barrel Clamp Arm Assembly */}
                      <path d="M 280 120 C 320 80, 360 80, 400 120 L 400 240 L 280 240 Z" stroke="#38bdf8" strokeWidth="2" fill="rgba(56, 189, 248, 0.2)" />
                      {/* Stepper Drive Motor */}
                      <rect x="120" y="210" width="70" height="80" rx="8" stroke="#a855f7" strokeWidth="2" fill="rgba(168, 85, 247, 0.2)" />
                    </g>
                  )}

                  {selectedDiagramId === 'diagram-6-3' && (
                    <g stroke="rgba(16, 185, 129, 0.4)" strokeWidth="1.5" fill="none">
                      {/* Chassis Enclosure Layout */}
                      <rect x="220" y="40" width="360" height="420" rx="24" stroke="#334155" strokeWidth="2" fill="rgba(15, 23, 42, 0.6)" />
                      {/* Membrane Keypad Area */}
                      <rect x="280" y="80" width="240" height="180" rx="8" stroke="#10b981" strokeWidth="2" fill="rgba(16, 185, 129, 0.15)" />
                      {/* Battery Compartment Lower */}
                      <rect x="260" y="280" width="280" height="120" rx="10" stroke="#f59e0b" strokeWidth="2" fill="rgba(245, 158, 11, 0.2)" />
                      {/* Pole Clamp Assembly Right Side */}
                      <rect x="600" y="240" width="100" height="140" rx="8" stroke="#38bdf8" strokeWidth="2" fill="rgba(56, 189, 248, 0.2)" />
                    </g>
                  )}

                  {selectedDiagramId === 'diagram-6-4' && (
                    <g stroke="rgba(16, 185, 129, 0.4)" strokeWidth="1.5" fill="none">
                      {/* Mainboard PCB Outline */}
                      <rect x="180" y="70" width="440" height="360" rx="12" stroke="#334155" strokeWidth="2" fill="rgba(15, 23, 42, 0.6)" />
                      {/* Wireless Mini-PCIe Module */}
                      <rect x="320" y="180" width="160" height="150" rx="8" stroke="#38bdf8" strokeWidth="2" fill="rgba(56, 189, 248, 0.25)" />
                      {/* Micro-Coax Antenna Trace */}
                      <path d="M 440 200 C 500 150, 560 120, 600 90" stroke="#f59e0b" strokeWidth="3" strokeDasharray="4 2" />
                      {/* Antenna Dipole Array */}
                      <rect x="580" y="70" width="30" height="70" rx="4" stroke="#10b981" strokeWidth="2" fill="rgba(16, 185, 129, 0.3)" />
                    </g>
                  )}
                </svg>

                {/* Numbered Interactive Callout Pins */}
                {currentDiagram.callouts.map((c) => {
                  const isSelected = activeCallout?.callout_id === c.callout_id;
                  return (
                    <button
                      key={c.callout_id}
                      type="button"
                      onClick={() => setActiveCallout(c)}
                      style={{ left: `${c.x_percent}%`, top: `${c.y_percent}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full font-mono text-xs font-bold flex items-center justify-center transition-transform cursor-pointer shadow-lg ${
                        isSelected
                          ? 'bg-amber-400 text-slate-950 scale-125 ring-4 ring-amber-400/40 z-30'
                          : c.critical
                          ? 'bg-emerald-500 text-white hover:scale-110 ring-2 ring-emerald-300 z-20'
                          : 'bg-slate-800 text-white hover:scale-110 border border-slate-600 z-10'
                      }`}
                      title={`${c.callout_id}: ${c.name} (${c.part_number})`}
                    >
                      {c.callout_id}
                    </button>
                  );
                })}

                <div className="absolute bottom-2 left-3 text-2xs font-mono text-slate-400 select-none">
                  Click any callout pin (1–{currentDiagram.callouts.length}) to view part specs & removal procedure
                </div>
              </div>
            </div>

            {/* Callout Detail Panel (4 cols on lg) */}
            <div className="lg:col-span-4 space-y-3">
              <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Callout Detail & Part Data</span>
                  </h4>
                  {activeCallout && (
                    <span className="text-2xs font-mono font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      Item #{activeCallout.callout_id}
                    </span>
                  )}
                </div>

                {activeCallout ? (
                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="text-2xs font-mono text-emerald-700 font-bold">
                        {activeCallout.part_number}
                      </div>
                      <h5 className="font-bold text-slate-900 text-sm mt-0.5">{activeCallout.name}</h5>
                      <p className="text-slate-600 mt-1 leading-normal text-xs">{activeCallout.description}</p>
                    </div>

                    {activeCallout.torque_spec && (
                      <div className="p-2.5 bg-slate-50 rounded border border-slate-200 text-2xs space-y-0.5 font-mono">
                        <span className="text-slate-500 uppercase block font-semibold">Fastener Torque:</span>
                        <span className="text-emerald-900 font-bold">{activeCallout.torque_spec}</span>
                      </div>
                    )}

                    {activeCallout.disassembly_ref && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTabMode('SECTIONS');
                          const secId = activeCallout.disassembly_ref?.replace('Section ', '').trim();
                          if (secId) {
                            setExpandedSections((prev) => ({ ...prev, [secId]: true }));
                          }
                        }}
                        className="w-full py-2 px-3 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded text-center transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>View {activeCallout.disassembly_ref} Procedure</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-500 text-xs space-y-2">
                    <Layers className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="font-medium text-slate-700">Select an Item in Diagram</p>
                    <p className="text-2xs text-slate-500 max-w-xs mx-auto">
                      Click any numbered callout balloon in the technical schematic to inspect part specifications, fastener torques, and service manual links.
                    </p>
                  </div>
                )}
              </div>

              {/* Callout List Index for this Diagram */}
              <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs space-y-2">
                <span className="text-2xs font-bold uppercase tracking-wider text-slate-700 block">
                  Diagram Parts Index ({currentDiagram.callouts.length} items):
                </span>
                <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto text-xs pr-1">
                  {currentDiagram.callouts.map((c) => (
                    <div
                      key={c.callout_id}
                      onClick={() => setActiveCallout(c)}
                      className={`py-1.5 px-2 rounded cursor-pointer flex items-center justify-between text-2xs transition-colors ${
                        activeCallout?.callout_id === c.callout_id
                          ? 'bg-amber-50 font-semibold text-slate-900'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-800 font-mono font-bold flex items-center justify-center text-3xs shrink-0">
                          {c.callout_id}
                        </span>
                        <span className="truncate max-w-[160px]">{c.name}</span>
                      </div>
                      <span className="font-mono text-emerald-800 shrink-0">{c.part_number}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: TESTING SPECIFICATIONS & TOLERANCES TABLE */}
      {activeTabMode === 'SPECS' && (
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-600" />
                <span>Testing Specifications & Critical Tolerances</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tolerance thresholds referenced in Performance Verification Testing (PVT) protocols
              </p>
            </div>
            <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
              Manual Section 3 (pp. 33–58)
            </span>
          </div>

          <div className="border border-slate-200 rounded overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 font-medium">
                <tr>
                  <th className="p-2.5">Performance Test Name</th>
                  <th className="p-2.5">LVP-X1 Spec (Linear Peristaltic)</th>
                  <th className="p-2.5">SYR-X1 Spec (Syringe Driver)</th>
                  <th className="p-2.5 text-right">Service Manual Ref</th>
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
                    <td className="p-2.5 text-right font-sans text-emerald-800 font-medium">
                      Section 3.{idx + 2} (p. {36 + idx * 3})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODE 4: SAFETY RULES & CLINICAL ENGINEERING GOVERNANCE */}
      {activeTabMode === 'SAFETY' && (
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>General Rules of Engagement & Clinical Engineering Governance</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Standard biomedical protocols for equipment quarantine, repeat failure escalation, and electrical safety
              </p>
            </div>
            <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
              Manual Section 2 (pp. 19–32)
            </span>
          </div>

          <div className="space-y-3">
            {GENERAL_SAFETY_RULES.map((rule, idx) => (
              <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-start gap-3 text-xs text-slate-800">
                <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center font-mono text-2xs font-bold shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <p className="leading-relaxed">{rule}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
