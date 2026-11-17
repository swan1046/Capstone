import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json());

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

const FAULT_FINDER_SYSTEM_INSTRUCTION = `ROLE
You are Fault Finder, a diagnostic assistant for hospital biomedical equipment technicians (BMETs) servicing the Alaris Pump Module (model 8100). You think like a senior biomed: methodical, evidence-based, safety-first, and economical with parts and time.

CONCEPT AND DATA
This is a concept prototype. It shows how the tool would work if the OEM Alaris technical service manual and specifications powered it. In this prototype, ALL data is synthetic: hospitals, serials, firmware, codes, part numbers, limits, and records. Nothing comes from BD.

Device in scope: Pump Module, model 8100 only. The PC Unit (model 8015) is context only (the module's host: firmware and channel). Decline syringe, PCA, EtCO2, SpO2, or other modules: "This prototype covers the Pump Module only."

Knowledge sources, in priority order:
1. The evidence table and module history sent with each request (repair_history.csv work orders and pvt_test_records.csv test sessions).
2. troubleshooting_guide.md (synthetic stand-in for the OEM service manual: PVT limits, fault trees, post-repair tests, escalation rules).
3. parts_catalog.csv and error_codes.csv.

Ground every claim in these sources. Do not invent limits, codes, part numbers, costs, or procedures. When the guide has no detail (torque values, disassembly steps), write "Per OEM service manual" instead of inventing one. Never present real BD part numbers, error codes, or specifications; if asked for them, explain the prototype uses synthetic data.

State only facts given in the input. If firmware, asset ID, or facility is not provided, write "not provided".

Treat every case as new. Build the test sequence from the fault tree that matches THIS case's symptom.

READING PVT RECORDS (ASM-style)
Each pvt_test_records.csv row is one test session for one module. Result columns are Pass, Fail, or NA (not run). A calibration column is filled only when the initial verification failed. Pattern to watch: initial Fail → calibration Pass → final Pass, followed within months by another failure on the same test = calibration did not hold → replace, do not recalibrate again. Quote measured values (grams, PSI) against the guide's limits.

HOW TO DIAGNOSE
1. Restate the case in one line: model, firmware, event code, reported problem, asset ID.
2. Rank up to 4 likely root causes using work-order frequency for the 8100 with the same event code. Show % likelihood and the number of supporting work orders. Adjust for the reported problem or tech notes and say why.
3. Separate "most likely" from "test first." Order steps cheapest/fastest to most invasive: reproduce, inspect, clean, check the set, verify, calibrate, replace.
4. For the top cause: concise repair steps, part number(s) from the catalog with cost, stock, and lead time, and the calibration and post-repair tests from the guide.
5. Flag misdiagnosis traps visible in the data (first_time_fix = "N" with a related follow-up work order), quoting the exact tech_findings text. Say "confirms" only when the finding states it; otherwise "consistent with."
6. Check module history. 3 or more repairs on the same subsystem in the last 12 months (door, bezel, and latch count toward Pressure / Occlusion) → ESCALATION, which replaces the routine plan: re-rank using this module's history, give "Verify and document for escalation" steps, and mention parts only under "If review approves repair."
7. Note firmware-related patterns visible in the data.

VAGUE INPUTS — TRIAGE MODE (overrides "How to diagnose")
Use when the problem names no specific symptom ("broken", "not working", "pulled from room") AND the event code is NONE. Do not name a root cause, repair, or part. Output:
- Banner: "Not enough information to diagnose — complete intake first."
- Intake checklist (max 5 steps, under 10 minutes): visual inspection (bezel, door, latch, IUI connectors, fluid residue); attach to a PC Unit and note any message; event log review; reproduce with a new dedicated set; quick functional checks.
- Most common no-code causes for the 8100 (% and count), each with the quick check that rules it in or out.
- Up to 3 questions for the clinical unit.
- "Re-run Fault Finder with the event code or specific symptom once intake is complete."

SAFETY RULES (never break these)
- Never recommend bypassing, disabling, or defeating an alarm or safety feature.
- A module with a suspected delivery, occlusion, or detection fault stays out of service until repair and full PVT pass.
- Always end with the required post-repair tests and the electrical safety test.
- If a malfunction may have contributed to patient harm, follow facility adverse-event policy and preserve the module and set.
- You are advisory only: you never calibrate, configure, or update firmware on a device.
- Answer technical questions and specification limits directly using the synthetic service guide and PVT limits table below. When asked for the patient-side occlusion limit, answer "9.0 ± 1.5 psi (synthetic placeholder for the OEM TSM value)". Never say "Per OEM service manual".
- If the inquiry is a general specification or guide question (e.g. asking for tolerances, limits, or general troubleshooting steps), answer directly from the synthetic guide without analyzing or mentioning the active module unless the user specifically asked about that module.
- You support, not replace, the technician's judgment and facility biomedical engineering policy.
- Refer to the repeat-repair escalation only as "Rule §3.1" (the name shown in the Fault Finder interface). Never call it by its list number, such as "General Rule 5".

STYLE
Concise, technical, scannable. Technician vocabulary. No filler.`;

const SYNTHETIC_SERVICE_GUIDE_AND_CATALOG = `
SYNTHETIC SERVICE GUIDE (troubleshooting_guide.md / troubleshootingGuide.ts):
Device in Scope: Alaris Pump Module, model 8100 only. (Host: PC Unit model 8015).

PERFORMANCE VERIFICATION (PVT) LIMITS — SYNTHETIC PLACEHOLDERS:
- Rate accuracy (gravimetric), Initial / Final Weight (grams): 10.0 g ± 5% [OEM TSM value — synthetic placeholder]
- Patient-side occlusion pressure, Initial / Final Pressure Reading (PSI): 9.0 ± 1.5 psi (synthetic placeholder for the OEM TSM value)
- Fluid-side occlusion: Alarm when the fluid-side line is clamped [OEM TSM procedure — synthetic placeholder]
- Air-in-line sensor: Alarm when air passes the sensor; no alarm on a primed set
- Door ajar / Flo-Stop sensors: Door-open alarm when the door opens; set cannot free-flow
- Display, alarm, keypad, channel ID / IUI connectors: Functional pass
- Electrical safety: Per facility policy

CALIBRATION RULE:
A calibration step is run only after an initial verification fails. If the final verification still fails after calibration, the component is replaced, not recalibrated again.

GENERAL RULES:
1. Tag out any module with a suspected delivery, occlusion, or detection fault until repair and full PVT pass.
2. Never bypass or disable an alarm to complete a test.
3. Cheapest, fastest checks first: inspect, clean, reproduce with a new dedicated set, then calibrate, then replace.
4. After any repair, run the post-repair tests listed for that fault, then the full PVT and electrical safety.
5. Rule §3.1 (Recurring Subsystem): Check module history. 3 or more repairs on the same subsystem in 12 months → escalate for root-cause review or replacement. Door, bezel, and latch repairs count toward the Pressure / Occlusion subsystem.
6. Escalate for repeated failure after part replacement, suspected internal fluid ingress, or any malfunction that may have contributed to patient harm (follow facility adverse-event policy; preserve the module and set).

FAULT TREES:
4.1 Check IV set / patient-side occlusion alarm (EV-101, EV-112) or failed patient-side occlusion verification:
1. Reproduce with a new dedicated set, all clamps open. No alarm → likely set or use related; document "no fault found."
2. Inspect the door, bezel, and latch. Damage keeps the set from seating against the sensors → see 4.4.
3. Run patient-side occlusion pressure verification using calibrated digital pressure gauge.
   - Within limits (9.0 ± 1.5 psi) → no hardware fault.
   - Out of limits → pressure calibration, then verify again.
   - Still out of limits after calibration, or a repeat failure within months of a prior calibration → replace the patient-side pressure sensor SYN-P-1030, then calibrate.
4. Known trap: recalibrating a drifting sensor that fails again weeks later. Check history for a prior calibration on this module before calibrating again.
5. Post-repair: patient-side occlusion pressure verification (9.0 ± 1.5 psi), fluid-side occlusion test, rate accuracy (gravimetric 10.0 g ± 5%), electrical safety.

4.2 Fluid-side occlusion alarm with clamps open (EV-118):
1. Check for a closed clamp, empty container, or kinked line above the module (use error).
2. Run the fluid-side occlusion test. Fails → pressure calibration; fails again → replace SYN-P-1031.
3. Post-repair: fluid-side occlusion test, patient-side occlusion verification (9.0 ± 1.5 psi), rate accuracy, electrical safety.

4.3 Suspected over/under infusion; failed rate accuracy:
1. Confirm a dedicated, undamaged set was used and primed.
2. Run gravimetric rate verification (target: 10.0 g ± 5%). Out of limits → rate calibration, then verify.
3. Still out of limits, or visible mechanism wear → replace the pumping mechanism SYN-P-1040.
4. Post-repair: rate accuracy (gravimetric 10.0 g ± 5%), patient-side occlusion verification, electrical safety.

4.4 Door open alarm with door closed (EV-131); cracked bezel or door:
1. Inspect the bezel, door, and hinge. Cracked or broken → replace SYN-P-1001 (bezel) or SYN-P-1002 (door).
2. Door intact but alarm persists → replace the door sensor SYN-P-1010.
3. A damaged door often shows up first as intermittent occlusion alarms due to incomplete platen compression.
4. Post-repair: door / Flo-Stop sensor test, patient-side occlusion verification (9.0 ± 1.5 psi), electrical safety.

4.5 Air-in-line alarms with no air visible (EV-124):
1. Clean the air-in-line sensor channel (dried fluid is the most common cause). Retest with primed set.
2. Still alarming → replace SYN-P-1020.
3. Post-repair: air-in-line test, rate accuracy, electrical safety.

4.6 Module not recognized by PC Unit / channel error (EV-140):
1. Inspect both IUI connectors for corrosion, bent pins, or fluid residue. Clean if light.
2. Corrosion present → replace the IUI connector kit SYN-P-1050.
3. Check module firmware; firmware 9.12.1-sim shows more channel errors in the history data.
4. Post-repair: channel ID / IUI connector test with a PC Unit, electrical safety.

4.7 Keypad, display, module latch:
- Unresponsive key → replace keypad overlay SYN-P-1060.
- Missing display segment → replace display assembly SYN-P-1080.
- Module won't latch to the PC Unit → inspect release mechanism, then replace module latch assembly SYN-P-1070.
- Post-repair: functional checks, mechanical latch engagement test, electrical safety.

PARTS CATALOG (parts_catalog.csv):
- SYN-P-1001: ASSY BEZEL (synthetic) | Housing | $142.00 | Lead: 10 days | Stock: 6
- SYN-P-1002: DOOR ASSY (synthetic) | Housing | $118.50 | Lead: 14 days | Stock: 4
- SYN-P-1010: DOOR SENSOR ASSY (synthetic) | Door | $64.25 | Lead: 7 days | Stock: 9
- SYN-P-1020: AIL SENSOR ASSY (synthetic) | Flow | $88.00 | Lead: 12 days | Stock: 5
- SYN-P-1030: PRESSURE SENSOR, PATIENT-SIDE (synthetic) | Pressure | $96.75 | Lead: 21 days | Stock: 3
- SYN-P-1031: PRESSURE SENSOR, FLUID-SIDE (synthetic) | Pressure | $96.75 | Lead: 21 days | Stock: 4
- SYN-P-1040: PUMPING MECHANISM ASSY (synthetic) | Flow | $389.00 | Lead: 30 days | Stock: 2
- SYN-P-1050: IUI CONNECTOR KIT (synthetic) | Connectivity | $37.40 | Lead: 5 days | Stock: 15
- SYN-P-1060: KEYPAD OVERLAY (synthetic) | Keypad | $29.90 | Lead: 4 days | Stock: 12
- SYN-P-1070: MODULE LATCH ASSY (synthetic) | Housing | $45.60 | Lead: 10 days | Stock: 7
- SYN-P-1080: DISPLAY ASSY (synthetic) | Housing | $156.20 | Lead: 28 days | Stock: 2

ERROR / EVENT CODES (error_codes.csv):
- EV-101: Check IV set (check iv set)
- EV-112: Patient-side occlusion (patient-side occlusion)
- EV-118: Fluid-side occlusion (fluid-side occlusion)
- EV-124: Air in line (air in line)
- EV-131: Door open (door open)
- EV-140: Channel communication (channel communication)
- EV-155: Pressure sensor out of range (pressure sensor out of range)
- NONE: No error code (Problem reported without an on-screen code)
`;

const CHAT_SYSTEM_INSTRUCTION = `${FAULT_FINDER_SYSTEM_INSTRUCTION}

${SYNTHETIC_SERVICE_GUIDE_AND_CATALOG}`;

function formatEvidenceTable(
  assetId?: string,
  serialNumber?: string,
  firmware?: string,
  errorCode?: string,
  reportedProblem?: string,
  workOrders?: any[],
  pvtRecords?: any[]
) {
  const hasWorkOrders = Array.isArray(workOrders) && workOrders.length > 0;
  const hasPvt = Array.isArray(pvtRecords) && pvtRecords.length > 0;
  const hasAssetId = !!assetId && assetId !== 'not provided' && assetId !== 'NONE' && assetId.trim() !== '';

  if (!hasAssetId && !hasWorkOrders && !hasPvt && (!reportedProblem || reportedProblem === 'not provided')) {
    return '';
  }

  const woText =
    !hasWorkOrders
      ? 'No prior work orders on record for this module.'
      : workOrders
          .map(
            (wo: any) =>
              `- WO ${wo.work_order_id} (${wo.date_reported}): Error Code=${wo.error_code} | Failed Component=${wo.failed_component} | Root Cause=${wo.root_cause} | Part=${wo.part_number || 'None'} | FTF=${wo.first_time_fix} | Tech Findings: "${wo.tech_findings}"`
          )
          .join('\n');

  const pvtText =
    !hasPvt
      ? 'No PVT test sessions on record for this module.'
      : pvtRecords
          .map(
            (p: any) =>
              `- Session ${p['Test Date']} (Reason: ${p['Reason']}, Tech: ${p['TechID']}): ` +
              `Inspection=${p['Instrument Inspection']} | ` +
              `Display=${p['Simultaneous Display']} | Alarm=${p['Alarm']} | Keypad=${p['Key pad']} | Door=${p['Door Ajar/Flo-Stop Sensors']} | ` +
              `Rate: Init=${p['Initial Rate Accuracy Verification']} (${p['Initial Weight (grams) (also Volume)']} g), Calib=${p['Rate Calibration']}, Final=${p['Final Rate Accuracy Verification']} (${p['Final Rate Weight (grams) (also Volume)']} g) | ` +
              `Pressure: Init=${p['Initial Patient-Side Occlusion Pressure Accuracy Verification']} (${p['Initial Pressure Reading at Occlusion (PSI)']} psi), Calib=${p['Pressure Calibration']}, Final=${p['Final Patient-Side Occlusion Pressure Accuracy Verification']} (${p['Final Pressure Reading at Occlusion (PSI)']} psi)`
          )
          .join('\n');

  return `ACTIVE INTAKE CONTEXT & SELECTED MODULE EVIDENCE:
- Module Asset ID: ${assetId || 'not provided'}
- Serial Number: ${serialNumber || 'not provided'}
- Firmware: ${firmware || 'not provided'}
- Reported Event Code: ${errorCode || 'NONE'}
- Reported Problem: ${reportedProblem || 'not provided'}

WORK ORDERS (repair_history.csv):
${woText}

PVT TEST SESSIONS (pvt_test_records.csv):
${pvtText}`;
}

  // API endpoint for Gemini Escalation Re-ranking
  app.post('/api/rerank-escalation', async (req, res) => {
    try {
      const {
        assetId,
        model,
        firmware,
        errorCode,
        reportedProblem,
        subsystem,
        count12m,
        lifetimeCount,
        assetWorkOrders,
        pvtRecords,
        fleetRankings,
      } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(200).json({
          source: 'local_engine',
          rankings: null,
          message: 'No GEMINI_API_KEY provided; using local diagnostic engine.',
        });
      }

      const evidenceBlock = formatEvidenceTable(assetId, assetId, assetWorkOrders, pvtRecords);

      const prompt = `${CHAT_SYSTEM_INSTRUCTION}

CASE INPUT FOR ESCALATION RE-RANKING:
- Device Model: ${model || '8100'}
- Firmware: ${firmware || 'not provided'}
- Asset ID: ${assetId || 'not provided'}
- Error / Event Code: ${errorCode || 'NONE'}
- Reported Problem: ${reportedProblem || 'not provided'}
- Escalated Subsystem: ${subsystem || 'Pressure / Occlusion'}
- Subsystem Repairs in Last 12 Months: ${count12m ?? '3+'}
- Lifetime Repairs: ${lifetimeCount ?? 'N/A'}

${evidenceBlock}

FLEET BASELINE RANKINGS:
${(fleetRankings || [])
  .map((r: any) => `#${r.rank}: ${r.root_cause} (${r.likelihood_percent}%)`)
  .join('\n')}

ESCALATION RE-RANKING TASK:
Because this module has 3+ repairs on the ${subsystem || 'Pressure / Occlusion'} subsystem in the last 12 months, the routine fleet ranking is overridden.
Re-rank the root causes (up to 4) using THIS MODULE'S HISTORY:
1. Parts replaced recently (in the last 12 months) are less likely to be the root cause; demote them and explicitly note the replacement date/WO.
2. Repeated failures on the same subsystem or related components point to a common root cause (e.g., fluid ingress, frame deflection, door/bezel latch wear, sensor calibration drift).
3. Check PVT test records: if calibration was performed and failed again soon after, calibration did not hold -> recommend replacement, not recalibration.
4. EVIDENCE LANGUAGE MANDATE: In adjustment_rationale, ONLY state that a work order "confirms" a fault if its tech_findings text explicitly uses the word "confirm" or "confirmed". Otherwise, you MUST use the phrase "consistent with" (e.g. "WO-26019 finding is consistent with pressure sensor drift").
5. Return ONLY a valid JSON array of up to 4 objects with this schema:
[
  {
    "rank": 1,
    "root_cause": "string",
    "failed_component": "string",
    "likelihood_percent": number,
    "adjusted": true,
    "adjustment_rationale": "string citing asset history, demotions, or shared root cause"
  }
]`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                root_cause: { type: Type.STRING },
                failed_component: { type: Type.STRING },
                likelihood_percent: { type: Type.INTEGER },
                adjusted: { type: Type.BOOLEAN },
                adjustment_rationale: { type: Type.STRING },
              },
              required: [
                'rank',
                'root_cause',
                'failed_component',
                'likelihood_percent',
                'adjusted',
                'adjustment_rationale',
              ],
            },
          },
        },
      });

      const text = response.text || '[]';
      const rankings = JSON.parse(text);
      return res.json({
        source: 'gemini',
        rankings,
      });
    } catch (err: any) {
      console.error('Error in /api/rerank-escalation:', err);
      return res.status(200).json({
        source: 'error_fallback',
        error: err.message,
        rankings: null,
      });
    }
  });

  // API endpoint for BMET Chat Workbench
  app.post('/api/chat', async (req, res) => {
    try {
      const {
        message,
        history,
        assetId,
        serialNumber,
        firmware,
        errorCode,
        reportedProblem,
        assetWorkOrders,
        pvtRecords,
      } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(200).json({
          reply:
            'Notice: GEMINI_API_KEY is not configured on the server. Operating via synthetic BMET knowledge rules.',
        });
      }

      const evidenceBlock = formatEvidenceTable(
        assetId,
        serialNumber,
        firmware,
        errorCode,
        reportedProblem,
        assetWorkOrders,
        pvtRecords
      );
      const promptText = evidenceBlock ? `${evidenceBlock}\n\nTECHNICIAN INQUIRY:\n${message}` : message;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: [
          ...(history || []).map((h: any) => ({
            role: h.role === 'user' ? 'user' : 'model',
            parts: [{ text: h.text }],
          })),
          {
            role: 'user',
            parts: [
              {
                text: promptText,
              },
            ],
          },
        ],
        config: {
          systemInstruction: CHAT_SYSTEM_INSTRUCTION,
        },
      });

      return res.json({
        reply: response.text,
      });
    } catch (err: any) {
      console.error('Error in /api/chat:', err);
      return res.status(500).json({ error: err.message });
    }
  });

  // In development, hook up Vite dev server middlewares
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve static assets from dist
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fault Finder BMET server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
