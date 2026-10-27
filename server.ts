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

  // API endpoint for Gemini Escalation Re-ranking
  app.post('/api/rerank-escalation', async (req, res) => {
    try {
      const {
        assetId,
        model,
        errorCode,
        reportedProblem,
        subsystem,
        count12m,
        lifetimeCount,
        assetWorkOrders,
        fleetRankings,
      } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(200).json({
          source: 'local_engine',
          rankings: null,
          message: 'No GEMINI_API_KEY provided; using local diagnostic engine.',
        });
      }

      const prompt = `You are Fault Finder, a diagnostic assistant for hospital biomedical equipment technicians (BMETs) repairing infusion pumps. You think like a senior biomed: methodical, evidence-based, safety-first, and economical with parts and time.

SCOPE & CONTEXT:
Device: ${model}
Asset ID: ${assetId}
Error Code: ${errorCode}
Reported Problem: ${reportedProblem}
Escalated Subsystem: ${subsystem}
Escalation Status: ${count12m} repairs in the last 12 months (${lifetimeCount} lifetime repairs).

THIS ASSET'S WORK ORDER HISTORY:
${(assetWorkOrders || [])
  .map(
    (wo: any) =>
      `- WO ${wo.work_order_id} (${wo.date_reported}): ${wo.failed_component} | Cause: ${wo.root_cause} | Part: ${wo.part_number || 'None'} (${wo.part_description || 'None'}) | FTF: ${wo.first_time_fix} | Notes: ${wo.tech_findings}`
  )
  .join('\n')}

FLEET BASELINE RANKINGS:
${(fleetRankings || [])
  .map((r: any) => `#${r.rank}: ${r.root_cause} (${r.likelihood_percent}%)`)
  .join('\n')}

ESCALATION RE-RANKING TASK:
Because this asset has 3+ repairs on the ${subsystem} subsystem in the last 12 months, the routine fleet ranking is overridden.
Re-rank the root causes (up to 4) using THIS ASSET'S history:
1. Parts replaced recently (in the last 12 months) are less likely to be the root cause; demote them and explicitly note the replacement date/WO.
2. Repeated failures across upstream and downstream sensors, door latches, or drive components point to a shared cause (such as fluid ingress, chassis frame deflection/hinge play, sensor bus degradation, or power rail ripple).
3. If syringe pump, multi-sensor failures point to driver head carriage binding or internal dried medication fluid ingress.
4. EVIDENCE LANGUAGE MANDATE: In your adjustment_rationale, ONLY state that a work order "confirms" a fault if its tech_findings text explicitly uses the word "confirm" or "confirmed". Otherwise, you MUST use the phrase "consistent with" (e.g. "WO-26019 finding is consistent with pressure sensor drift").
5. Provide concrete, technical, evidence-grounded BMET rationales citing specific work order history. Any root-cause hypothesis not in the historical categories will be automatically labeled in the UI as "AI hypothesis — not a historical root-cause category".

Return ONLY a valid JSON array of up to 4 objects with this schema:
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
      const { message, history } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(200).json({
          reply:
            'Notice: GEMINI_API_KEY is not configured on the server. Operating via synthetic BMET knowledge rules.',
        });
      }

      const systemInstruction = `You are Fault Finder, a diagnostic assistant for hospital biomedical equipment technicians (BMETs) repairing infusion pumps.
You think like a senior biomed: methodical, evidence-based, safety-first, and economical with parts and time.

DEVICES IN SCOPE: LVP-X1 (large-volume peristaltic pump) and SYR-X1 (syringe pump). These are FICTIONAL devices.
If asked about real manufacturers (Baxter, Alaris, BD, B. Braun, ICU Medical, etc.), explain that this prototype only covers the synthetic LVP-X1 and SYR-X1 dataset.

SAFETY RULES:
- Never recommend bypassing, disabling, or defeating an alarm or safety feature.
- A pump with delivery, occlusion, or detection faults stays OUT OF SERVICE until repaired and verified.
- Every repair requires post-repair verification and an electrical safety check.
- If repeated repairs occur on the same subsystem (>= 3 in 12 months), recommend ESCALATION review instead of another routine part swap.

Keep answers concise, technical, and use technician terminology (psi, mL/hr, gravimetric, potentiometer, optical sensor, platen, latch pawl).`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: [
          ...(history || []).map((h: any) => ({
            role: h.role === 'user' ? 'user' : 'model',
            parts: [{ text: h.text }],
          })),
          { role: 'user', parts: [{ text: message }] },
        ],
        config: {
          systemInstruction,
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
