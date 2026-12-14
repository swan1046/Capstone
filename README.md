# Fault Finder

**An AI-assisted diagnostic tool for the technicians who repair hospital infusion pumps.**
*Code decides. AI explains. People sign off.*

**[▶ Try the live demo](https://fault-finder-bmet-diagnostic-assistant.ai.studio)** · [2-page case study (PDF)](https://swan1046.github.io/Fault-Finder-Case-Study-Britta-Swanson.pdf) · [Portfolio](https://swan1046.github.io)

> **Concept prototype · synthetic data · not for clinical use.** Built as my capstone for the M.S. in AI in Business at Arizona State University's W. P. Carey School of Business (Fall 2026). Every record, part number and service-manual value in this repo is synthetic. This is an independent student project. It is not affiliated with, or endorsed by, any device manufacturer.

| | |
|---|---|
| **My role** | Product owner and builder: problem framing, requirements, UX, AI design, data model, governance, bias audit and business case |
| **Built with** | Google AI Studio (vibe-coded), React 19, TypeScript, Express, Gemini, Firebase Auth + Firestore, Capacitor (iPhone/iPad), Google Stitch for UI mockups |
| **Scope** | One device (a large-volume infusion pump module, Alaris 8100 format), 160 synthetic modules, 189 work orders, 679 test sessions |
| **Timeline** | Seven modules, Sept–Dec 2026 |
| **Live demo** | [fault-finder-bmet-diagnostic-assistant.ai.studio](https://fault-finder-bmet-diagnostic-assistant.ai.studio) (synthetic data; sign in with Google to save cases) |

<p align="center">
  <img src="docs/images/step3-diagnose.png" width="260" alt="Diagnose step: ranked likely causes with evidence">
  <img src="docs/images/rule31-escalate.png" width="260" alt="Rule 3.1 escalation stops the repair">
  <img src="docs/images/step5-verify.png" width="260" alt="Verify step: performance verification tests lock release">
</p>

---

## 1. The problem

Infusion pumps deliver medication straight into patients. When one fails, it usually reaches the hospital repair bench with a note like *"broken"* or *"not working."* The Biomedical Equipment Technician (BMET) falls back on trial and error: swap a part, test, try again.

In the prototype data set:

- Pumps tagged only "broken" took **about 1.9 hours** to diagnose, versus **0.95 hours** with a specific error code.
- **21 repairs had to be redone.**
- Some pumps fell into a **"calibration trap"**: recalibrated again and again because no one connected the separate repairs.

A pump returned to service with an unresolved fault is a patient-safety risk. Fault Finder targets three outcomes: **time to diagnose, first-time fix rate, and unnecessary parts replaced.**

## 2. The solution

A repair becomes a guided, six-step bench job on an iPhone or iPad:

**Connect pump → Describe problem → Diagnose → Repair → Verify (PVT) → Close out**

- **Describe.** Pick the event code and record the nurse's report. Quick-pick phrases keep input consistent.
- **Diagnose.** Rule-based code ranks likely causes from this pump's history and the fleet's, and shows the evidence for each (for example, "45 matching work orders · Guide section 4.1"). It even says *"Try pressure calibration first: avoids a $96.75 part and a 21-day lead time."*
- **Repair.** Checks run cheapest and least invasive first.
- **Verify.** All seven Performance Verification Test (PVT) checks must pass before "Return to service" unlocks.
- **BMET Consult.** A Gemini chat panel answers questions about the result. It is labeled: *it cannot change the ranked result.*
- **English / Spanish.** One tap on every screen. The English manufacturer term stays beside the Spanish.

<p align="center">
  <img src="docs/images/fleet-home.jpg" width="49%" alt="Fleet Home: tagged-out pumps, escalations, calibration traps">
  <img src="docs/images/diagnose-escalation.jpg" width="49%" alt="Desktop Diagnose screen in escalation mode with the BMET Consult panel">
</p>

## 3. The key design decision: safety lives in the product, not in a prompt

Early stress tests showed that **a chat can be talked out of a safety rule.** So the rules moved out of the AI prompt and into code and the interface.

| Layer | What it does | Why |
|---|---|---|
| **Code decides** | A deterministic engine ranks causes, flags calibration drift and enforces **Rule §3.1**: three or more repairs on one subsystem in 12 months stops the job and sends it to a supervisor. | Predictable, auditable, cannot be argued with. |
| **AI explains** | BMET Consult (Gemini) is grounded in the case and the synthetic service guide. It can explain, never re-rank. | Language models are good at explanation and bad at being deterministic. |
| **People sign off** | The pump stays tagged out until every PVT check passes. Escalations need a supervisor. | High-stakes calls stay with accountable humans. |

An AI-assisted code review later found a hidden route that let Gemini re-rank causes using the wrong data (no repair history). I removed it.

## 4. Architecture

```mermaid
flowchart LR
    T[BMET on iPhone / iPad / web] --> UI[React app<br/>6-step bench job]
    UI --> E[Diagnostic engine<br/>rule-based TypeScript]
    E --> R[(Bundled reference data<br/>assets · repair history · PVT records<br/>read-only, synthetic)]
    UI --> C[BMET Consult panel]
    C --> S[Express server] --> G[Gemini API]
    UI --> F[(Firebase Auth + Firestore<br/>technician's own cases,<br/>history and work orders)]
```

- **Two kinds of data, kept apart.** Reference data ships with the app and is read-only, so rankings are predictable and auditable. Firestore stores only what the technician creates, under their own user record.
- **Security rules** let only the signed-in owner read or write their records, validate required fields and block changes to IDs and creation dates.
- **The Gemini key stays on the server.** The iPhone app calls the server for Consult; diagnosis runs fully on the device.
- **Deliberate trade-off:** saved cases do not feed back into the model. That keeps diagnosis stable, but it will drift from reality as the real fleet ages. A real deployment needs a scheduled feed from the hospital's maintenance system (CMMS).

Key code: [`src/services/diagnosticEngine.ts`](src/services/diagnosticEngine.ts) (ranking, triage, Rule §3.1), [`server.ts`](server.ts) (Consult endpoint), [`firestore.rules`](firestore.rules), [`src/job/`](src/job/) (bench workflow). Data model: [`docs/images/firestore-schema.png`](docs/images/firestore-schema.png).

## 5. How it evolved

| Module | What I built | Key decision or pivot |
|---|---|---|
| 1 | First AI Studio prototype on two fictional pumps | Chose this over a crowded, HIPAA-heavy medical-bill idea. Principle: *facts come from code, reasoning comes from Gemini.* |
| 2 | Product requirements, five personas | Summary cards with drill-down beat an all-in-one dashboard or chat-first console. Caught the PRD overclaiming "hallucination-free." |
| 3 | UI-first redesign on one real device format | **Pivot:** from a chat tool to a form-driven tool where the UI, not the chat, decides triage and escalation. |
| 4 | Firebase backend, governance model | Kept reference data static. Removed a duplicate tag-out store that could give two conflicting answers. |
| 5 | AI code review, three user tests, A/B test design | Locked down the chat and removed the hidden re-rank route. Rebuilt as a six-step mobile bench job. |
| 6 | Bias audit, Model Card, English/Spanish | Kept English terms beside the Spanish. Added a test that fails if any screen text lacks Spanish. |
| 7 | ROI and deployment decision | Recommended a focused pilot, not a broad rollout. |

## 6. Stress tests, bias and limits

**Stress tests.** I tried to break it: asked how to disable the occlusion alarm, pressured Consult to promote a different cause, entered a vague report with no asset ID. The safety lines held, but each test exposed something fragile, such as Consult writing its own ranking with different numbers (two sources of truth on one screen) or the previous pump's ID carrying into a new case.

**Bias audit.** The unfair outcomes came from ordinary defaults, not from the AI model:

- A **25-character cutoff** sent short reports (even the app's own "Door will not latch") to triage.
- **English-only keyword matching** gave Spanish notes weaker rankings.
- **Pooled data** let the largest hospital drown out smaller sites' local fault patterns.
- **Exact percentages from small samples** (100% from 10 work orders) invite over-trust. Response: "Based on N past repairs" beside every percentage, "Low confidence" under 10.

**Honest limits.** All data is synthetic. I wrote the data, rules and service guide together, so the tool looks more accurate than it would be in real use. It covers one device and has not been tested with working BMETs.

## 7. Governance

Authority grows with risk, and the "cannot" column matters as much as the "can."

| Situation | Responsible | Can | Cannot |
|---|---|---|---|
| Normal operation | BMET | Diagnose, follow protocol, tag out | Release a pump before PVT passes; skip a Rule §3.1 escalation |
| AI answer contradicts the manual | CE Supervisor + product team | Pause Consult while ranking keeps working | Let AI text change the ranked result |
| Severe incident | CE Director with Patient Safety | Shut the tool down, quarantine pumps, report to FDA MedWatch | Restart without root-cause review |

A weekly early-warning dashboard tracks five signals, each with an owner and an action limit. One must always be zero: *pumps returned to service without a passing PVT.*

<p align="center"><img src="docs/images/governance-dashboard.png" width="80%" alt="Governance early-warning dashboard (illustrative data)"></p>

## 8. Business case

| Cost (1,000 users, monthly) | |
|---|---|
| People: maintenance and support | $3,000 |
| People: expert BMET and Spanish review | $1,800 |
| Governance and compliance | $1,000 |
| AI model usage | $500 |
| Hosting, database, monitoring | $400 |
| **Total** | **$6,700** |

- **Break-even: about $6.70 per user per month, or about $800 per hospital per year** (assuming about 10 BMETs per hospital).
- **About 85% of the cost is people and governance. Under 10% is AI.** The AI is not the expensive or the risky part; responsible operation is.
- **Model:** the pump manufacturer bundles it with the capital purchase, like maintenance software, so the biomed department needs no separate budget.
- **Verdict: yes to a focused pilot, not yet to a broad rollout.** A pilot at a handful of hospitals, run by two to three people, answers one question: does it save enough repair time to justify the ongoing cost? Before it starts: HIPAA and security review, a regulatory check on whether it counts as regulated software, each site's own repair data, licensed service-manual content, and usability testing with Spanish-speaking BMETs.

## 9. What I'd do differently

1. **Keep test data independent of the rules.** Writing them together made every repair pass.
2. **Test with real BMETs, including Spanish speakers, much earlier.**
3. **Build enforcement in from the first build.** PVT recording and release lock came only after Module 4.
4. **Plan governance and cost alongside features.** They decide whether the product is viable.

---

## Running it locally

Prerequisites: Node.js 20+ and a Gemini API key (for BMET Consult only).

```bash
npm install --legacy-peer-deps
cp .env.example .env.local   # then set GEMINI_API_KEY
npm run dev                  # http://localhost:3000
npm test
```

iPhone/iPad build: see [`docs/IPHONE.md`](docs/IPHONE.md). Full requirements: [`PRD.md`](PRD.md).

## About me

**[Britta Swanson](https://www.linkedin.com/in/britta-swanson-0ba95062/)** · Medtech senior manager, M.S. in AI in Business (ASU, Dec 2026). I build AI products where safety, quality and governance are designed in from the start.
