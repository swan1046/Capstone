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
import { DeviceModel, DiagnosticCaseInput, TriageReport, Asset, PvtRecord, WorkOrder } from '../types/index.ts';
import assetsData from '../data/assets.json';
import repairsData from '../data/repairs.json';
import pvtRecordsData from '../data/pvtRecords.json';

const assetsList: Asset[] = assetsData as unknown as Asset[];
const repairsList: WorkOrder[] = repairsData as unknown as WorkOrder[];
const pvtRecordsList: PvtRecord[] = pvtRecordsData as unknown as PvtRecord[];

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  content: string;
  parsedCase?: DiagnosticCaseInput;
  serviceGuideTarget?: { sectionId?: string };
}

interface ChatWorkbenchProps {
  onLoadCaseInEngine: (caseInput: DiagnosticCaseInput) => void;
  onOpenServiceGuide?: (target: { sectionId?: string }) => void;
  diagnoseAssetId?: string | null;
}

export const ChatWorkbench: React.FC<ChatWorkbenchProps> = ({
  onLoadCaseInEngine,
  onOpenServiceGuide,
  diagnoseAssetId,
}) => {
  const [selectedAssetId, setSelectedAssetId] = useState<string>(diagnoseAssetId || '');

  useEffect(() => {
    if (diagnoseAssetId && diagnoseAssetId !== 'not provided') {
      setSelectedAssetId(diagnoseAssetId);
    } else if (!diagnoseAssetId) {
      setSelectedAssetId('');
    }
  }, [diagnoseAssetId]);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'assistant',
      timestamp: '15:46',
      content:
        `Fault Finder ready. Grounded in Alaris Pump Module (Model 8100) synthetic datasets: 160 registered modules (PM-1001…PM-1160), 189 historical work orders, 11 catalog parts, 679 PVT test records, and Service Guide (synthetic troubleshooting_guide.md).\n\nPaste an intake ticket or ask a question about diagnostic rankings, tolerances, parts, or calibration procedures.`,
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

    // Only include a module's work orders and PVT records when:
    // 1. the user mentions an asset ID or serial in the message, OR
    // 2. a module is selected in the Diagnose screen (or actively chosen in this console)
    let activeModuleId: string | null = null;

    const assetIdMatch = userText.match(/PM-\d{4}/i)?.[0]?.toUpperCase();
    if (assetIdMatch && assetsList.some((a) => a.asset_id === assetIdMatch)) {
      activeModuleId = assetIdMatch;
      setSelectedAssetId(assetIdMatch);
    } else {
      const serialMatch = assetsList.find(
        (a) =>
          a.serial_number &&
          a.serial_number.length > 3 &&
          userText.toLowerCase().includes(a.serial_number.toLowerCase())
      );
      if (serialMatch) {
        activeModuleId = serialMatch.asset_id;
        setSelectedAssetId(serialMatch.asset_id);
      } else if (diagnoseAssetId && diagnoseAssetId !== 'not provided') {
        activeModuleId = diagnoseAssetId;
      } else if (selectedAssetId && selectedAssetId !== '' && selectedAssetId !== 'not provided') {
        activeModuleId = selectedAssetId;
      }
    }

    const targetAsset = activeModuleId ? assetsList.find((a) => a.asset_id === activeModuleId) : null;
    const targetWOs = activeModuleId ? repairsList.filter((r) => r.asset_id === activeModuleId) : [];
    const targetPVT = targetAsset
      ? pvtRecordsList.filter((p) => p['Serial No.'] === targetAsset.serial_number)
      : [];

    try {
      const historyPayload = messages.slice(-6).map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.content,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          history: historyPayload,
          assetId: activeModuleId || undefined,
          serialNumber: targetAsset?.serial_number || undefined,
          assetWorkOrders: targetWOs,
          pvtRecords: targetPVT,
        }),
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
              serviceGuideTarget: localParsed.serviceGuideTarget,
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
        serviceGuideTarget: response.serviceGuideTarget,
      },
    ]);
    setLoading(false);
  };

  const generateBmetResponse = (
    text: string
  ): {
    content: string;
    parsedCase?: DiagnosticCaseInput;
    serviceGuideTarget?: { sectionId?: string };
  } => {
    const t = text.toLowerCase();

    // Check if user is asking about real manufacturers
    if (
      t.includes('baxter') ||
      t.includes('braun') ||
      t.includes('icumedical') ||
      t.includes('plum') ||
      t.includes('medfusion') ||
      t.includes('syr-x1') ||
      t.includes('lvp-x1')
    ) {
      return {
        content: `Notice: This prototype covers the synthetic Alaris Pump Module (Model 8100) dataset only. Real-world medical device manufacturers, syringe/other modules, and commercial serial numbers are outside the scope of this system.`,
      };
    }

    // Check if user asks about Service Guide, fault trees, or rules
    if (
      t.includes('manual') ||
      t.includes('guide') ||
      t.includes('fault tree') ||
      t.includes('safety rule')
    ) {
      return {
        content: `SERVICE GUIDE (SYNTHETIC) — troubleshooting_guide.md:\n` +
          `Synthetic technical stand-in for Alaris Pump Module (Model 8100):\n` +
          `• Performance Verification (PVT) Limits Table\n` +
          `• General Biomedical Safety Rules (Lockout, Set Integrity, Platen Inspection)\n` +
          `• Fault Tree 4.1: Upstream Occlusion (EV-100)\n` +
          `• Fault Tree 4.2: Downstream / Patient-Side Occlusion (EV-101)\n` +
          `• Fault Tree 4.3: Free Flow Detected (EV-108)\n` +
          `• Fault Tree 4.4: Air-in-Line Alarm (EV-112)\n` +
          `• Fault Tree 4.5: Door Ajar / Flo-Stop Alarm (EV-131)\n` +
          `• Fault Tree 4.6: Channel Communication Failure (EV-140)\n` +
          `• Fault Tree 4.7: Pumping Mechanism Failure (EV-150)\n\n` +
          `Click below to open the synthetic Service Guide drawer.`,
        serviceGuideTarget: { sectionId: 'limits' },
      };
    }

    // Check if user asks about specs
    if (t.includes('spec') || t.includes('tolerance') || t.includes('threshold') || t.includes('limit')) {
      if (t.includes('flow') || t.includes('rate') || t.includes('accuracy') || t.includes('weight')) {
        return {
          content: `SPECIFICATIONS — RATE ACCURACY (GRAVIMETRIC):\n` +
            `• Model 8100: 10.0 g ± 5% Initial / Final Weight (troubleshooting_guide.md)\n` +
            `Testing is conducted gravimetrically using an analytical balance and degassed distilled water. Out of spec allows rate calibration; visible mechanism wear requires pumping mechanism replacement (SYN-P-1040).`,
          serviceGuideTarget: { sectionId: 'limits' },
        };
      }
      if (t.includes('occlusion') || t.includes('pressure')) {
        return {
          content: `SPECIFICATIONS — OCCLUSION & PRESSURE (MODEL 8100):\n` +
            `• Patient-Side Occlusion Pressure: 9.0 ± 1.5 psi (synthetic placeholder for the OEM TSM value)\n` +
            `• Fluid-Side Occlusion: Alarm when fluid-side line is clamped (troubleshooting_guide.md)\n` +
            `Rule: Recalibrate if sensor is out of spec but adjustable. Replace if sensor drift recurs (SYN-P-1030 for patient-side, SYN-P-1031 for fluid-side).`,
          serviceGuideTarget: { sectionId: 'limits' },
        };
      }
      if (t.includes('air') || t.includes('ail')) {
        return {
          content: `SPECIFICATIONS — AIR-IN-LINE SENSOR:\n` +
            `• Alarm when air bubble passes sensor; no alarm on a primed dedicated set (troubleshooting_guide.md).\n` +
            `Inspect sensor channel and clean dried residue before replacing sensor assembly (SYN-P-1020).`,
          serviceGuideTarget: { sectionId: 'limits' },
        };
      }
    }

    // Check if input is a case to diagnose (e.g. contains model or error code or problem)
    const detectedModel: DeviceModel = '8100';

    let detectedCode = 'NONE';
    const codeMatch = text.match(/EV-\d{3}|E-\d{3}/i);
    if (codeMatch) {
      detectedCode = codeMatch[0].toUpperCase();
    }

    let detectedAsset = 'not provided';
    const assetMatch = text.match(/PM-\d{4}/i);
    if (assetMatch) {
      detectedAsset = assetMatch[0].toUpperCase();
    }

    let detectedFirmware = 'not provided';
    const fwMatch = text.match(/9\.\d+(\.\d+)?(-sim)?/i);
    if (fwMatch) {
      detectedFirmware = fwMatch[0];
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
        serviceGuideTarget: { sectionId: 'rules' },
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

    // Synthetic Service Guide Reference
    if (diag.matchingFaultTree) {
      reply += `SERVICE GUIDE (SYNTHETIC) REFERENCE (§${diag.matchingFaultTree.id}):\n`;
      reply += `• Section: Fault Tree ${diag.matchingFaultTree.id} — ${diag.matchingFaultTree.title}\n`;
      reply += `• Standard: troubleshooting_guide.md synthetic stand-in for OEM TSM\n\n`;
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
      serviceGuideTarget: diag.matchingFaultTree
        ? { sectionId: diag.matchingFaultTree.id }
        : { sectionId: 'limits' },
    };
  };

  const sampleQueries = [
    'PM-1037 showing EV-101 occlusion alarm with no restriction',
    'PM-1035 displays EV-101 occlusion alarm with no kink',
    'Pump not working, pulled from room, no error code',
    'PM-1001 on firmware 9.12.1-sim with EV-140 channel error',
    'What are the specifications for patient-side occlusion and rate accuracy?',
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

      {/* Selected Module Evidence Context Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200 shadow-2xs text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-700 font-mono text-2xs uppercase tracking-wider">
            Active Module Evidence:
          </span>
          <select
            value={selectedAssetId}
            onChange={(e) => setSelectedAssetId(e.target.value)}
            className="text-xs font-mono font-bold bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-900 focus:outline-emerald-500"
          >
            <option value="">None (General Consult / No Module Attached)</option>
            {assetsList.map((a) => (
              <option key={a.asset_id} value={a.asset_id}>
                {a.asset_id} ({a.serial_number} · FW {a.firmware_version} · {a.facility})
              </option>
            ))}
          </select>
        </div>
        {selectedAssetId ? (
          <div className="flex items-center gap-2 text-2xs font-mono text-slate-500">
            <span className="font-semibold text-slate-700">
              {repairsList.filter((r) => r.asset_id === selectedAssetId).length}
            </span>{' '}
            Work Orders
            <span>·</span>
            <span className="font-semibold text-slate-700">
              {
                pvtRecordsList.filter(
                  (p) =>
                    p['Serial No.'] ===
                    assetsList.find((a) => a.asset_id === selectedAssetId)?.serial_number
                ).length
              }
            </span>{' '}
            PVT Sessions
          </div>
        ) : (
          <div className="flex items-center gap-2 text-2xs font-mono text-slate-400">
            <span className="italic">General consult mode — no module history attached</span>
          </div>
        )}
      </div>

      {/* Query Suggestion Chips */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {sampleQueries.map((q, i) => (
          <button
            key={i}
            onClick={() => {
              setInput(q);
              const m = q.match(/PM-\d{4}/i)?.[0]?.toUpperCase();
              if (m && assetsList.some((a) => a.asset_id === m)) {
                setSelectedAssetId(m);
              }
            }}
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

                {(m.parsedCase || m.serviceGuideTarget) && m.sender === 'assistant' && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-end gap-2">
                    {m.serviceGuideTarget && onOpenServiceGuide && (
                      <button
                        onClick={() => onOpenServiceGuide(m.serviceGuideTarget!)}
                        className="px-2.5 py-1 text-2xs font-sans font-semibold bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 rounded transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <BookOpen className="w-3 h-3 text-emerald-400" />
                        <span>Open Service Guide (synthetic)</span>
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
