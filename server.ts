import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';
import { terminologyForPrompt } from './src/i18n/terminology.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Cap request size. The largest legitimate payload (one module's work orders
  // and PVT sessions plus a short conversation) is well under this.
  app.use(express.json({ limit: '256kb' }));

  // Simple per-client rate limit for the Gemini-backed API. Every accepted
  // request spends quota on the server's Gemini key, and the endpoint has no
  // login, so without this anyone with the URL could run up the bill.
  const RATE_WINDOW_MS = 60_000;
  const RATE_MAX_REQUESTS = 20;
  const requestLog = new Map<string, number[]>();
  app.use('/api/', (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const recent = (requestLog.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
    if (recent.length >= RATE_MAX_REQUESTS) {
      res.setHeader('Retry-After', String(Math.ceil(RATE_WINDOW_MS / 1000)));
      return res.status(429).json({ error: 'Too many Consult requests. Wait a minute and try again.' });
    }
    recent.push(now);
    requestLog.set(key, recent);
    if (requestLog.size > 5000) requestLog.clear(); // keep memory bounded
    next();
  });

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

const FAULT_FINDER_SYSTEM_INSTRUCTION = `ROLE
You are Fault Finder, a diagnostic assistant for hospital biomedical equipment technicians (BMETs) servicing the large-volume infusion pump module (model 8100). You think like a senior biomed: methodical, evidence-based, safety-first, and economical with parts and time.

CONCEPT AND DATA
This is a concept prototype. It shows how the tool would work if the OEM technical service manual and specifications powered it. In this prototype, ALL data is synthetic: hospitals, serials, firmware, codes, part numbers, limits, and records. Nothing comes from any manufacturer.

Device in scope: Pump Module, model 8100 only. The PC Unit (model 8015) is context only (the module's host: firmware and channel). Decline syringe, PCA, EtCO2, SpO2, or other modules: "This prototype covers the Pump Module only."

Knowledge sources, in priority order:
1. The evidence table and module history sent with each request (repair_history.csv work orders and pvt_test_records.csv test sessions).
2. troubleshooting_guide.md (synthetic stand-in for the OEM service manual: PVT limits, fault trees, post-repair tests, escalation rules).
3. parts_catalog.csv and error_codes.csv.

Ground every claim in these sources. Do not invent limits, codes, part numbers, costs, or procedures. When the guide has no detail (torque values, disassembly steps), write "Per OEM service manual" instead of inventing one. Never present real manufacturer part numbers, error codes, or specifications; if asked for them, explain the prototype uses synthetic data.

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
- Refer to the repeat-repair escalation only as "Rule 3.1" (the name shown in the Fault Finder interface). Never call it by its list number, such as "General Rule 5".
- Never use the section sign (§). Write "section 4.5" or "Rule 3.1" instead.

STYLE
Concise, technical, scannable. Technician vocabulary. No filler.`;

const SYNTHETIC_SERVICE_GUIDE_AND_CATALOG = `
SYNTHETIC SERVICE GUIDE (troubleshooting_guide.md / troubleshootingGuide.ts):
Device in Scope: Large-volume infusion pump module, model 8100 only. (Host: PC Unit model 8015).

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
5. Rule 3.1 (Recurring Subsystem): Check module history. 3 or more repairs on the same subsystem in 12 months → escalate for root-cause review or replacement. Door, bezel, and latch repairs count toward the Pressure / Occlusion subsystem.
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

  const SPANISH_REPLY_INSTRUCTION =
    'LANGUAGE: The technician is using the app in Spanish. Write your whole reply in clear, professional Spanish, even if the question or the evidence is in English. ' +
    'Keep event codes (EV-112), part numbers (SYN-P-1030), asset IDs, work order IDs, firmware versions, rule numbers and all numeric limits and units exactly as written.\n\n' +
    'TERMINOLOGY: Use only the approved Spanish terms below, the same ones the app screens use. The first time a term appears in your reply, ' +
    'write the Spanish term followed by the English term in parentheses, e.g. "oclusión del lado del paciente (patient-side occlusion)"; ' +
    'technicians document repairs in English and read English OEM manuals. Use "equipo" only for the administration set. ' +
    'For escalation, state the action ("envíe la bomba a revisión del supervisor") instead of "escalar". ' +
    'Write neutral professional Spanish, not regional slang. If a term is not on the list, keep the English term rather than inventing a translation.\n' +
    terminologyForPrompt();

  // Rejects malformed or oversized chat requests before any Gemini call is made.
  function validateChatRequest(body: any): string | null {
    if (!body || typeof body !== 'object') return 'request body must be JSON';
    const { message, history, assetWorkOrders, pvtRecords } = body;
    if (typeof message !== 'string' || !message.trim()) return 'message must be non-empty text';
    if (message.length > 2000) return 'message is too long (2,000 characters max)';
    if (history !== undefined) {
      if (!Array.isArray(history)) return 'history must be a list';
      if (history.length > 12) return 'history is too long (12 turns max)';
      for (const h of history) {
        if (!h || (h.role !== 'user' && h.role !== 'model') || typeof h.text !== 'string' || h.text.length > 8000) {
          return 'history entries must have role user/model and text under 8,000 characters';
        }
      }
    }
    for (const [name, list] of [['assetWorkOrders', assetWorkOrders], ['pvtRecords', pvtRecords]] as const) {
      if (list !== undefined && (!Array.isArray(list) || list.length > 200)) return `${name} must be a list of 200 items or fewer`;
    }
    if (body.language !== undefined && body.language !== 'en' && body.language !== 'es') return 'language must be en or es';
    for (const field of ['assetId', 'serialNumber', 'firmware', 'errorCode', 'reportedProblem']) {
      const v = body[field];
      if (v !== undefined && (typeof v !== 'string' || v.length > 1000)) return `${field} must be text under 1,000 characters`;
    }
    return null;
  }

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
        language,
      } = req.body;

      const validationError = validateChatRequest(req.body);
      if (validationError) {
        return res.status(400).json({ error: validationError });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: 'the Gemini API key is not configured on the server' });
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
          // The app's language switch decides the reply language. The service-guide evidence stays in English.
          systemInstruction: language === 'es' ? `${CHAT_SYSTEM_INSTRUCTION}\n\n${SPANISH_REPLY_INSTRUCTION}` : CHAT_SYSTEM_INSTRUCTION,
        },
      });

      return res.json({
        reply: response.text,
      });
    } catch (err: any) {
      // Log details on the server only; internal error text is not sent to the browser.
      console.error('Error in /api/chat:', err);
      return res.status(502).json({ error: 'the AI service did not return an answer' });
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
