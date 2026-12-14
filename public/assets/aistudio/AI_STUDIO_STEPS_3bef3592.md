# Moving Fault Finder to the Pump Module — AI Studio steps

Do one step per AI Studio prompt. After each step: check the app, then save a checkpoint
before the next one. If a step breaks something, use **Restore** on the previous checkpoint.

Files to attach are in `Biomed AI Tool/data/ai-studio/`:
`asset_registry.csv`, `repair_history.csv`, `parts_catalog.csv`, `error_codes.csv`,
`pvt_test_records.csv`, `troubleshooting_guide.md`.
The Gemini instructions are in `Biomed AI Tool/ai-studio/SYSTEM_INSTRUCTIONS.md`.

---

## Step 1 — Swap in the Pump Module data

Attach all six files, then send:

> Replace the app's data with the attached synthetic files. This prototype now covers ONE device:
> a large-volume infusion pump module, model "8100". Keep the existing diagnostic engine logic (rankings,
> misdiagnosis traps, 12-month escalation, triage mode) working on the new data.
>
> - Rebuild src/data/assets.json, repairs.json, parts.json, and errorCodes.json from
>   asset_registry.csv, repair_history.csv, parts_catalog.csv, and error_codes.csv. Same field
>   names as before.
> - Add src/data/pvtRecords.json from pvt_test_records.csv, keeping its column names exactly.
>   Add a TypeScript type for it.
> - Replace src/data/troubleshootingGuide.ts content with troubleshooting_guide.md (limits,
>   general rules, fault trees 4.1–4.7).
> - Change DeviceModel to just '8100'. Remove every SYR-X1 / LVP-X1 code path, preset, and label.
> - Subsystem mapping: door, bezel, door sensor, and module latch repairs count toward
>   "Pressure / Occlusion" for escalation.
> - Update the one-click case presets to these:
>   1. PM-1037, EV-101, "Check IV set alarm, no restriction" (should trigger ESCALATION)
>   2. PM-1035, EV-101, "Occlusion alarm with no kink" (has a calibrate-then-replace history)
>   3. No asset, NONE, "Pump not working, pulled from room" (should trigger TRIAGE MODE)
>   4. Any module on firmware 9.12.1-sim, EV-140, "Module not recognized by PC Unit"
> Do not change the visual design.

**Check:** Asset Registry shows 160 Pump Modules (PM-1001…PM-1160), Work Orders shows 189,
Parts shows 11 `SYN-P-` parts. Preset 1 shows an escalation alert; preset 3 shows triage mode.

## Step 2 — New Gemini instructions

> Replace the systemInstruction used by /api/chat and the rerank prompt in /api/rerank-escalation
> in server.ts with the text below. Send the selected module's work orders AND its
> pvtRecords rows with each request.
>
> (paste the whole SYSTEM_INSTRUCTIONS.md here)

**Check:** ask the console "What's the patient-side occlusion limit?" — it should answer
9.0 ± 1.5 psi and call it a synthetic placeholder. Ask about a syringe module — it should decline.

## Step 3 — Scale back to five screens

> Reduce the navigation to five tabs: Fleet Home, Diagnose, Calibrate & Verify, Device History,
> Parts.
> - Diagnose = the current Diagnostic Engine, with Triage as a mode inside it and the BMET
>   Consult chat as a side panel.
> - Device History = Asset Registry + Work Orders merged: pick a module, see its timeline.
> - Remove the Executive PRD tab and button from the app.
> - Remove the OEM Service Manual tab, src/data/oemServiceManual.ts, the exploded diagrams, and
>   the torque tables. Fault-tree references open a "Service Guide (synthetic)" drawer instead.
> Keep the current colors, fonts, and components.

## Step 4 — Concept and IP labels

> - Replace "[OEM] Compatible Architecture" with "Concept for a large-volume infusion pump module".
> - Add a small header label: "Concept prototype · synthetic data · not for clinical use".
> - Add a footer: "Synthetic data. Not affiliated with or endorsed by any manufacturer."
> - Next to any limit, code, or part number, show a small chip "TSM ref (synthetic)" that
>   shows the guide section on hover.

## Step 5 — Calibrate & Verify screen (new)

> Build the Calibrate & Verify tab from pvtRecords. Pick a module (search by asset ID or serial),
> then show its latest test session as a checklist in this order: Instrument Inspection,
> functional checks, Rate accuracy (Initial → Calibration → Final, with grams vs. the
> 10.0 g ± 5% limit), Patient-side occlusion pressure (Initial → Calibration → Final, PSI vs.
> 9.0 ± 1.5). Pass = emerald, Fail = red, NA = gray. Show earlier sessions below as a compact
> table. Flag "calibration did not hold" when a test failed again within 6 months of a passing
> calibration. Read-only: no buttons that claim to calibrate a device.

## Step 6 — Device History polish

> In Device History, show one timeline per module mixing work orders and PVT sessions, with the
> "X in last 12 months (Y lifetime)" badge per subsystem and the escalation alert at the top
> when it applies.

---

### Demo cases already in the data

| Module | What it shows |
|---|---|
| PM-1037 | Escalation: 4 Pressure/Occlusion repairs in 12 months (3 sensor, 1 bezel) |
| PM-1160 | Escalation driven by bezel and door repairs (door counts toward occlusion) |
| PM-1035 | Misdiagnosis trap: WO-27016 calibrated, WO-27026 replaced the sensor |
| Firmware 9.12.1-sim | 16 of 30 EV-140 channel errors |
