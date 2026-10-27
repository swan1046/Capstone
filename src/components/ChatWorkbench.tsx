import React, { useState, useRef, useEffect } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Bot,
  Copy,
  CornerDownLeft,
  Cpu,
  ExternalLink,
  HelpCircle,
  Layers,
  RotateCcw,
  Send,
  User,
  Wrench,
  Zap,
} from 'lucide-react';
import { runDiagnosis } from '../services/diagnosticEngine.ts';
import { DeviceModel, DiagnosticCaseInput, TriageReport } from '../types/index.ts';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  content: string;
  parsedCase?: DiagnosticCaseInput;
  oemManualTarget?: { sectionId?: string; diagramId?: string; page?: number };
}

interface ChatWorkbenchProps {
  onLoadCaseInEngine: (caseInput: DiagnosticCaseInput) => void;
  onOpenServiceManual?: (target: { sectionId?: string; diagramId?: string; page?: number }) => void;
}

export const ChatWorkbench: React.FC<ChatWorkbenchProps> = ({
  onLoadCaseInEngine,
  onOpenServiceManual,
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'assistant',
      timestamp: '15:46',
      content:
        `Fault Finder ready. Loaded synthetic datasets: 210 registered assets (140 LVP-X1, 70 SYR-X1), 30 catalog parts, 13 error codes, 641 historical work orders, and 10 service guide fault trees.\n\nGrounding strictly in LVP-X1 & SYR-X1 synthetic data. Paste a clinical work order intake or ask a diagnostic question to begin.`,
    },
  ]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userText = input.trim();
    const newMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content: userText,
    };

    setMessages((prev) => [...prev, newMsg]);
    setInput('');
    setLoading(true);

    try {
      const historyPayload = messages.slice(-6).map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.content,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText, history: historyPayload }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.reply) {
          const localParsed = generateBmetResponse(userText);
          setMessages((prev) => [
            ...prev,
            {
              id: (Date.now() + 1).toString(),
              sender: 'assistant',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              content: data.reply,
              parsedCase: localParsed.parsedCase,
              oemManualTarget: localParsed.oemManualTarget,
            },
          ]);
          setLoading(false);
          return;
        }
      }
    } catch {
      // Fall through to local rule-based response
    }

    const response = generateBmetResponse(userText);
    setMessages((prev) => [
      ...prev,
      {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        content: response.content,
        parsedCase: response.parsedCase,
        oemManualTarget: response.oemManualTarget,
      },
    ]);
    setLoading(false);
  };

  const generateBmetResponse = (
    text: string
  ): {
    content: string;
    parsedCase?: DiagnosticCaseInput;
    oemManualTarget?: { sectionId?: string; diagramId?: string; page?: number };
  } => {
    const t = text.toLowerCase();

    // Check if user is asking about real manufacturers
    if (
      t.includes('baxter') ||
      t.includes('alaris') ||
      t.includes('bd') ||
      t.includes('braun') ||
      t.includes('icumedical') ||
      t.includes('plum') ||
      t.includes('medfusion')
    ) {
      return {
        content: `Notice: This prototype only covers the synthetic LVP-X1 and SYR-X1 dataset. Real-world medical device manufacturers and commercial model numbers are outside the scope of this system. Consult official manufacturer technical service documentation for non-prototype hardware.`,
      };
    }

    // Check if user asks about OEM Technical Service Manual, diagrams, or torque specs
    if (
      t.includes('manual') ||
      t.includes('diagram') ||
      t.includes('exploded') ||
      t.includes('torque') ||
      t.includes('figure 6') ||
      t.includes('fastener') ||
      t.includes('schematic')
    ) {
      if (t.includes('torque') || t.includes('fastener') || t.includes('in-lb')) {
        return {
          content: `OEM SERVICE MANUAL — FASTENER & TORQUE MATRIX (Appendix A, pp. 231–236):\n` +
            `• Sensor Bracket Screws: Torx T8 to 4.2 in-lbs (0.47 N·m)\n` +
            `• Door Latch & Hinges: Torx T10 to 4.5 in-lbs (0.51 N·m)\n` +
            `• Mechanism Platen Fasteners: Torx T10 to 5.5 in-lbs (0.62 N·m) with Loctite 242\n` +
            `• Chassis Assembly Screws: Torx T10 to 6.5 in-lbs (0.73 N·m)\n` +
            `• Syringe Drive Anti-Backlash Nut: Torx T8 to 3.8 in-lbs (0.43 N·m)\n` +
            `• Pole Clamp & Housing: Torx T15 to 8.0 in-lbs (0.90 N·m)\n\n` +
            `Always use a calibrated torque driver (2–10 in-lbs range). Never overtighten into polycarbonate chassis boss threading.`,
          oemManualTarget: { sectionId: 'app-a', page: 231 },
        };
      }

      if (t.includes('diagram') || t.includes('exploded') || t.includes('callout') || t.includes('figure')) {
        return {
          content: `OEM TECHNICAL SERVICE MANUAL — ILLUSTRATED PARTS BREAKDOWN (Section 6, pp. 170–210):\n` +
            `Available interactive technical diagrams:\n` +
            `• Figure 6-1 (p. 174): LVP-X1 Pumping Chamber & Fluid Barrier Exploded View\n` +
            `• Figure 6-2 (p. 182): SYR-X1 Drive Carriage & Lead Screw Assembly Exploded View\n` +
            `• Figure 6-3 (p. 195): Chassis, Inter-Unit Interface (IUI) & Main Logic\n` +
            `• Figure 6-4 (p. 204): Wireless RF Communications Module & Dual-Band Antenna\n\n` +
            `Click below to launch the interactive diagram viewer with callout pins, stock levels, and disassembly links.`,
          oemManualTarget: { diagramId: 'diagram-6-1', page: 174 },
        };
      }

      return {
        content: `OEM TECHNICAL SERVICE MANUAL (OEM-SM-ALX-REV-D, Rev D, 236 pages):\n` +
          `Synthetic BD Alaris Compatible Standard:\n` +
          `• Section 1: General Device Architecture & Physical Interface (pp. 1–13)\n` +
          `• Section 2: Clinical Safety Mandates & Ground Continuity Rules (pp. 14–26)\n` +
          `• Section 3: Preventive Maintenance & Comprehensive PVT Protocol (pp. 27–48)\n` +
          `• Section 4: Subsystem Fault Trees & Diagnostic Decision Matrix (pp. 49–121)\n` +
          `• Section 5: Field Disassembly, Replacement & Fastener Torque (pp. 122–169)\n` +
          `• Section 6: Illustrated Parts Breakdown (Interactive Exploded Diagrams, pp. 170–210)\n` +
          `• Section 7: Calibration Procedures & Reference Equipment (pp. 211–222)\n` +
          `• Section 8: Board Schematics & Inter-Unit Interface Pinouts (pp. 223–230)\n` +
          `• Appendix A: Fastener Torque Specification Matrix (pp. 231–236)\n\n` +
          `Click below to jump directly into the full interactive OEM service manual.`,
        oemManualTarget: { sectionId: '1.1', page: 1 },
      };
    }

    // Check if user asks about specs
    if (t.includes('spec') || t.includes('tolerance') || t.includes('threshold')) {
      if (t.includes('flow')) {
        return {
          content: `SPECIFICATIONS — FLOW RATE ACCURACY (GRAVIMETRIC):\n` +
            `• LVP-X1: ±5% at 25 and 125 mL/hr (OEM Manual §3.2, p. 28)\n` +
            `• SYR-X1: ±2% at 5 and 50 mL/hr (OEM Manual §3.4, p. 38)\n` +
            `Testing is conducted gravimetrically using an analytical balance and degassed distilled water. Out of spec with no visible wear allows flow calibration (§7.1); visible finger or platen grooving requires mechanism replacement (SYN-LV-3001).`,
          oemManualTarget: { sectionId: '3.2', page: 28 },
        };
      }
      if (t.includes('occlusion') || t.includes('pressure')) {
        return {
          content: `SPECIFICATIONS — OCCLUSION & PRESSURE:\n` +
            `• Downstream Occlusion Alarm Threshold: 10 ± 2 psi (both LVP-X1 and SYR-X1)\n` +
            `• Pressure Sensor Zero Offset: ±0.5 psi (force sensor equivalent on SYR-X1)\n` +
            `• Upstream Occlusion Alarm: Alarm within 60 s of closed upstream clamp (LVP-X1 only)\n` +
            `Rule: Recalibrate (§7.2) if sensor is out of spec but adjustable. Replace if zero offset exceeds ±0.5 psi and fails to hold, alarm does not fire by 18 psi, or fluid residue is present on sensor membrane.`,
          oemManualTarget: { sectionId: '3.3', page: 32 },
        };
      }
      if (t.includes('battery')) {
        return {
          content: `SPECIFICATIONS — BATTERY RUN TIME (NEW BATTERY):\n` +
            `• LVP-X1: ≥ 240 minutes at 125 mL/hr (Li-ion pack SYN-LV-8001)\n` +
            `• SYR-X1: ≥ 300 minutes at 5 mL/hr (Li-ion pack SYN-SY-8001)\n` +
            `If discharge test reveals run time below spec (commonly 45–110 min in historical WOs), replace the battery pack (OEM Manual §4.10, p. 109). Electrical safety test required following battery compartment opening.`,
          oemManualTarget: { sectionId: '4.10', page: 109 },
        };
      }
    }

    // Check if input is a case to diagnose (e.g. contains model or error code or problem)
    let detectedModel: DeviceModel = 'LVP-X1';
    if (t.includes('syr') || t.includes('syringe') || t.includes('e-401') || t.includes('e-402')) {
      detectedModel = 'SYR-X1';
    }

    let detectedCode = 'NONE';
    const codeMatch = text.match(/E-\d{3}/i);
    if (codeMatch) {
      detectedCode = codeMatch[0].toUpperCase();
    }

    let detectedAsset = 'not provided';
    const assetMatch = text.match(/(LV|SY)-\d{4}/i);
    if (assetMatch) {
      detectedAsset = assetMatch[0].toUpperCase();
    }

    let detectedFirmware = 'not provided';
    const fwMatch = text.match(/v?([34]\.[024])/i);
    if (fwMatch) {
      detectedFirmware = fwMatch[1];
    }

    // Run diagnostic engine
    const caseInput: DiagnosticCaseInput = {
      model: detectedModel,
      firmware: detectedFirmware,
      errorCode: detectedCode,
      reportedProblem: text,
      assetId: detectedAsset,
    };

    const diag = runDiagnosis(caseInput);

    if (diag.isTriageMode) {
      const triage = diag as TriageReport;
      return {
        content: `TRIAGE MODE: Not enough information to diagnose — complete intake first.\n\n` +
          `The reported problem contains no specific clinical symptom and error code is NONE.\n\n` +
          `INTAKE CHECKLIST (<10 min):\n` +
          `1. Visual inspection: cracked case, broken handle/pole clamp/bezel, door alignment, fluid ingress\n` +
          `2. Power-on self-test: note any displayed error code\n` +
          `3. Alarm/event log review: check timestamped alarms leading to pull from floor\n` +
          `4. Battery and AC check: disconnect mains, verify run indicator\n` +
          `5. Reproduce: load fresh dedicated set @ 125 mL/hr\n\n` +
          `COMMON CAUSES WHEN NO ERROR CODE IS SHOWN (${detectedModel}):\n` +
          triage.commonCausesWhenNone.slice(0, 3).map((c: { root_cause: string; percent: number; quickCheck: string }) => `• ${c.root_cause}: ${c.percent}% (${c.quickCheck})`).join('\n') +
          `\n\nQUESTIONS FOR NURSING UNIT:\n` +
          triage.clinicalQuestions.map((q: string, i: number) => `${i + 1}. ${q}`).join('\n') +
          `\n\nRe-run Fault Finder with the error code or specific symptom once intake is complete.`,
        parsedCase: caseInput,
        oemManualTarget: { sectionId: '2.1', page: 14 },
      };
    }

    // Standard Diagnosis
    let reply = `CASE RESTATEMENT:\n${diag.caseRestatement}\n\n`;

    if (diag.escalation.triggered) {
      reply += `*** ESCALATION ALERT ***\n`;
      reply += `Asset ${diag.escalation.asset_id} has ${diag.escalation.repair_count_12m} repairs on the ${diag.escalation.subsystem} subsystem in the last 12 months. Routine repair is overridden. Verify and document for root-cause review / clinical replacement.\n\n`;
    }

    reply += `ROOT CAUSE LIKELIHOOD RANKING:\n`;
    diag.rankings.forEach((r) => {
      reply += `#${r.rank}: ${r.root_cause} — ${r.likelihood_percent}% (${r.count} work orders)`;
      if (r.adjusted) reply += ` [Adjusted: ${r.adjustment_rationale}]`;
      reply += `\n`;
    });
    reply += `\n`;

    // OEM Tech Manual Reference
    if (diag.oemManual) {
      reply += `OEM SERVICE MANUAL REFERENCE (${diag.oemManual.document_id}):\n`;
      reply += `• Troubleshooting: ${diag.oemManual.primary_section.section_number} (${diag.oemManual.primary_section.page_range})\n`;
      if (diag.oemManual.disassembly_procedure) {
        reply += `• Disassembly: ${diag.oemManual.disassembly_procedure.section_number} (${diag.oemManual.disassembly_procedure.page_range}) | Torque: ${diag.oemManual.disassembly_procedure.torque_specs}\n`;
      }
      if (diag.oemManual.applicable_diagram) {
        reply += `• Exploded Diagram: ${diag.oemManual.applicable_diagram.figure} (p. ${diag.oemManual.applicable_diagram.page}) — ${diag.oemManual.applicable_diagram.callout_label}\n`;
      }
      if (diag.oemManual.verification_protocol) {
        reply += `• PVT Protocol: ${diag.oemManual.verification_protocol.section_number} (${diag.oemManual.verification_protocol.page_range})\n`;
      }
      reply += `\n`;
    }

    reply += `DIAGNOSTIC TEST SEQUENCE (Quickest/Cheapest to Invasive):\n`;
    diag.diagnosticSteps.forEach((s) => {
      reply += `${s.step_number}. ${s.title}: ${s.instruction}\n`;
    });
    reply += `\n`;

    reply += `ACTION PLAN (${diag.topCauseActionPlan.root_cause}):\n`;
    diag.topCauseActionPlan.repair_steps.forEach((step) => {
      reply += `• ${step}\n`;
    });

    if (diag.topCauseActionPlan.parts.length > 0) {
      const p = diag.topCauseActionPlan.parts[0];
      reply += `Part: ${p.part_number} (${p.description}) | Cost: $${p.unit_cost_usd.toFixed(2)} | Stock: ${p.in_stock_qty} | Lead: ${p.lead_time_days}d\n`;
    } else {
      reply += `Parts: No replacement parts required ($0.00)\n`;
    }
    reply += `Post-Repair Tests: ${diag.topCauseActionPlan.post_repair_tests.join('; ')}\n\n`;

    if (diag.misdiagnosisTraps.length > 0) {
      reply += `MISDIAGNOSIS TRAP:\n⚠️ ${diag.misdiagnosisTraps[0].trap_name}: ${diag.misdiagnosisTraps[0].prevention_rule}\n\n`;
    }

    if (diag.firmwareAdvisories.length > 0) {
      reply += `FIRMWARE ADVISORY:\n${diag.firmwareAdvisories[0]}\n\n`;
    }

    reply += `SAFETY: Pump must remain out of service and tagged until performance verification and electrical safety test pass.`;

    return {
      content: reply,
      parsedCase: caseInput,
      oemManualTarget: diag.oemManual
        ? {
            sectionId: diag.oemManual.primary_section.id,
            page: diag.oemManual.primary_section.start_page,
          }
        : undefined,
    };
  };

  const sampleQueries = [
    'LVP-X1 showing E-102 occlusion alarm with no kink, asset LV-1002',
    'SYR-X1 displays E-401 plunger not detected, asset SY-2033',
    'Pump pulled from room, nurse says broken, no error code',
    'Asset SY-2068 has E-402 syringe size error',
    'What are the specifications for flow rate accuracy on LVP-X1 and SYR-X1?',
    'LVP-X1 firmware 3.2 drops off wireless network repeatedly',
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          BMET Technician Consultation Console
        </h1>
        <p className="text-xs text-slate-600 mt-0.5">
          Direct evidence-grounded queries for tolerances, part specifications, work order history, and freeform case triage
        </p>
      </div>

      {/* Query Suggestion Chips */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {sampleQueries.map((q, i) => (
          <button
            key={i}
            onClick={() => setInput(q)}
            className="text-2xs bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded px-2.5 py-1 transition-colors text-left font-medium shadow-xs"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Messages Log */}
      <div className="bg-slate-900 rounded-lg border border-slate-800 shadow-sm flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-xs">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${
                m.sender === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1 text-2xs text-slate-400">
                {m.sender === 'assistant' ? (
                  <>
                    <Bot className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="font-semibold text-emerald-400">Fault Finder</span>
                  </>
                ) : (
                  <>
                    <User className="w-3.5 h-3.5 text-sky-400" />
                    <span className="font-semibold text-sky-400">Biomed Technician</span>
                  </>
                )}
                <span>· {m.timestamp}</span>
              </div>

              <div
                className={`p-3.5 rounded-lg max-w-2xl whitespace-pre-wrap leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-sky-950/70 border border-sky-800 text-sky-100'
                    : 'bg-slate-950/80 border border-slate-800 text-slate-200'
                }`}
              >
                {m.content}

                {(m.parsedCase || m.oemManualTarget) && m.sender === 'assistant' && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-end gap-2">
                    {m.oemManualTarget && onOpenServiceManual && (
                      <button
                        onClick={() => onOpenServiceManual(m.oemManualTarget!)}
                        className="px-2.5 py-1 text-2xs font-sans font-semibold bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 rounded transition-colors flex items-center gap-1.5 shadow-xs"
                      >
                        <BookOpen className="w-3 h-3 text-emerald-400" />
                        <span>Open in OEM Service Manual</span>
                        <ExternalLink className="w-2.5 h-2.5 text-emerald-400" />
                      </button>
                    )}

                    {m.parsedCase && (
                      <button
                        onClick={() => onLoadCaseInEngine(m.parsedCase!)}
                        className="px-2.5 py-1 text-2xs font-sans font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded transition-colors flex items-center gap-1 shadow-xs"
                      >
                        <span>Open in Full Diagnostic Engine</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-2xs text-slate-400 font-mono">
              <Bot className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
              <span>Analyzing repair history, fault trees, and asset records...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-slate-950 border-t border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a technical spec question or paste case intake notes..."
              className="flex-1 bg-slate-900 border border-slate-700 rounded px-3 py-2 text-xs text-white placeholder-slate-500 font-mono focus:outline-emerald-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:hover:bg-emerald-500 text-slate-950 font-bold rounded text-xs transition-colors flex items-center gap-1.5"
            >
              <span>Submit</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
