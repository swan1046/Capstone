# Product Requirements Document (PRD)

## 1. Product Name
**Fault Finder**  
*(Biomedical Equipment Technician Diagnostic Assistant & OEM Technical Service System)*

---

## 2. Product Purpose
### The Problem
In modern hospital systems, infusion pumps represent the largest volume of high-risk medical capital equipment (frequently 1,000–3,000 active channels per hospital), yet biomedical maintenance workflows suffer from systemic operational breakdowns:
1. **The "Parts Swapping" Reflex**: Biomedical technicians frequently default to replacing high-cost mechanical mechanisms ($642) or pressure transducers ($186–$295) when simple calibration, latch alignment, or a firmware update would resolve the issue at $0.
2. **Incomplete & Conflicting Nursing Intake**: Floor nurses routinely log vague work orders ("broken pls fix", "beeping") or submit clinical descriptions that directly contradict the onboard hardware error code (e.g., describing "line occlusion" when the pump logged code `E-401` for syringe detection), wasting 30+ minutes of bench triage time.
3. **Chronic Repeat Failures ("Come-Backs")**: Temporary fixes like sensor cleaning frequently pass a 2-minute bench test, only to fail again on patient floors within days, disrupting patient care and risking adverse clinical events.
4. **Fragmented OEM Manual Documentation**: Service documentation exists as 250-page static PDFs stored on shared network drives. Technicians lose critical bench time hunting for fastener torque specs, driver bit sizes, and exploded diagram part numbers across separate manuals.
5. **Chronic Asset Risk**: "Lemon" pumps with repeated subsystem failures remain in clinical rotation without executive visibility, increasing hospital liability and regulatory non-compliance.

### For Whom
**Fault Finder** is built for **Biomedical Equipment Technicians (BMETs)**, **Clinical Engineering Shop Leads**, and **Hospital Healthcare Technology Management (HTM) Leadership** servicing modular infusion pump fleets (specifically designed around modular large-volume infusion pump systems: Large-Volume Infusion Pumps and Syringe Infusion Modules).

---

## 3. Target Users

| Target User Persona | Operational Context | Primary Goals & System Interaction |
| :--- | :--- | :--- |
| **BMET I / Bench Technician** | Working at hospital biomedical repair workbenches diagnosing equipment pulled from floors. | • Receives incoming pumps, verifies intake notes, and runs physical bench diagnostics.<br>• Needs unambiguous, step-by-step repair instructions.<br>• Relies on interactive exploded diagrams, driver bit sizes, and torque specifications to complete teardowns and reassemblies.<br>• Executes post-repair Performance Verification Testing (PVT) and electrical safety tests. |
| **BMET II / Field Specialist** | Responding to intermittent floor alarms, critical care unit calls, and hospital wireless network drops. | • Triage vague floor complaints rapidly (&lt;10 minutes).<br>• Identifies firmware-specific anomalies (e.g. Firmware 3.2 wireless disconnect bug).<br>• Catches discrepancies between nurse complaints and logged pump hardware codes. |
| **BMET III / Shop Lead & Inventory Manager** | Overseeing biomedical workshop operations, spare parts budgets, and technician quality control. | • Audits parts consumption to avoid ordering $200–$650 mechanisms when procedural fixes exist.<br>• Reviews chronic "come-back" data where temporary cleaning failed.<br>• References the fallback "If this fails, next part" card for contingency inventory planning. |
| **Clinical Engineering Director / HTM Leadership** | Managing capital asset lifecycle, FDA recall compliance, Joint Commission audits, and device safety. | • Monitors chronic failure escalation alerts (&ge;3 repairs in 12 months) for device decommissioning or manufacturer warranty claims.<br>• Enforces mandatory safety lockouts, hospital tag-out status, and clinical safety compliance. |
| **Floor Nurse / Unit Coordinator** *(Intake Source)* | Operating pumps in ICU, Med-Surg, or Emergency settings; initiates maintenance tickets when pumps alarm or fail. | • Initiates work orders describing floor symptoms.<br>• Provides secondary details when BMET prompts structured triage questions. |

---

## 4. Core Functionality (What the AI Actually Does)

Fault Finder is a deterministic, evidence-grounded clinical intelligence engine. It strictly operates without generative hallucination by binding every recommendation to three verified data streams: (1) 641 historical fleet work orders, (2) deterministic clinical fault trees, and (3) a 236-page synthetic OEM-style Technical Service Manual (`OEM-SM-ALX-REV-D`).

### 4.1. Intelligent Intake Processing & Conflict Detection
* **Searchable Autocomplete Across 210 Assets**: Ingests the full asset registry (140 `LVP-X1` pumps and 70 `SYR-X1` syringe pumps). Real-time keystroke filtering auto-fills the known firmware version and facility location (e.g., `LV-1010` auto-fills `3.2` and `Facility-North`). Unknown asset IDs trigger an inline `"Asset not found"` alert.
* **Intake Conflict Warning**: Evaluates the semantic meaning of the reported problem against the entered error code and device model. If a discrepancy exists (e.g., nurse reports "occlusion alarm" but code is syringe plunger code `E-401`, or syringe symptoms are logged on an `LVP-X1`), the AI surfaces an alert:
  > **⚠️ Check intake: description and error code don't match**
* **Automated Triage Engine**: If a work order has error code `NONE` and vague text (e.g., "broken pls fix"), the AI activates Triage Mode, delivering a structured &lt;10 minute physical inspection protocol, statistical root cause distributions for un-coded failures, and specific questions to ask floor nurses.

### 4.2. Dual-Layer Evidence-Grounded Likelihood Ranking
* **Fleet Baseline Ranking**: Calculates root-cause probabilities across all 641 historical work orders matching the device model and error code.
* **Firmware-Adjusted Anomaly Layer ($n \ge 10$)**: If the firmware version is known and the specific subset (`Model` + `ErrorCode` + `Firmware`) has $\ge 10$ historical work orders displaying an anomaly (e.g., Firmware 3.2 on LVP-X1 with `E-601`), the AI surfaces the **Firmware-Adjusted Ranking Layer** *above* the fleet baseline and automatically overrides the top-cause action plan to target the known firmware patch.
* **Non-Historical Classification Flag**: Enforces strict grounding against historical failure categories. If any hypothesis outside the historical registry is evaluated, it is prominently labeled: *"AI hypothesis — not a historical root-cause category"*.

### 4.3. Cause-Specific Action Planning & Cost Optimization
* **Cause-Specific Repair Steps**: Generates procedural steps tailored directly to the top cause from `troubleshooting_guide.md` (e.g. Firmware Bug &rarr; *"Update firmware to 4.0; 24-hour network soak test"*). Generic boilerplate advice is strictly barred.
* **Dynamic Come-Back Frequency Analysis**: Scans historical repair records to compute empirical failure recurrence rates for temporary fixes:
  > *"Cleaning did not hold in 5 of 25 cases (3 → driver head, 2 → flange switch)."*
* **Potential Savings Banner**: When a $0 software or calibration fix outranks a physical part, the AI computes and displays the economic benefit:
  > **✨ Potential savings:** Firmware update first — avoids $295 part and 10-day lead time.
* **Fallback Next Part Forecasting**: If the top ranked cause requires no part ($0 procedural fix), the AI forecasts the #2 cause's part under:
  > **📦 If this fails, next part:** *(Part number, unit cost, live stock level, and lead time)*

### 4.4. Integrated OEM Technical Service Manual (`OEM-SM-ALX-REV-D`)
* **4-Pillar Quick Reference**: Formulates a direct OEM manual routing card:
  1. *Troubleshooting Guide*: Section number & page range (e.g., `Section 4.2, pp. 58–66`).
  2. *Disassembly Procedure*: Step-by-step procedure with required driver bits and torque specifications (e.g., `Section 5.2, Torx T8 to 4.2 in-lbs / 0.47 N·m`).
  3. *Exploded Diagram*: Figure number, page, and callout ID (e.g., `Figure 6-1, p. 174, Callout #4`).
  4. *PVT Protocol*: Verification section and tolerance threshold (e.g., `Section 3.3, 10 ± 2 psi`).
* **Interactive Illustrated Parts Breakdown (4 Vector Diagrams)**:
  - `Figure 6-1`: LVP-X1 Pumping Chamber & Fluid Barrier Exploded View
  - `Figure 6-2`: SYR-X1 Drive Carriage & Lead Screw Assembly Exploded View
  - `Figure 6-3`: Chassis, Inter-Unit Interface (IUI) & Main Logic
  - `Figure 6-4`: Wireless RF Communications Module & Dual-Band Antenna
  - Interactive clickable pins reveal part numbers, costs, inventory stock, fastener torques, and disassembly procedures.
* **Parts Table & Test Step Cross-Referencing**: Every part in the repair plan has an interactive badge (`Figure 6-1 (#4)`) jumping directly to the diagram pin; all test steps cite manual sections (`OEM Manual §3.3 (p. 32)`).

### 4.5. Chronic Failure Escalation Governance & Safety Mandates
* **Chronic Repeat Subsystem Alert**: Evaluates trailing 12-month work orders for the selected asset. If $\ge 3$ repairs occurred on the same subsystem, the AI locks out routine repairs and commands:
  > **🚨 Escalation Protocol: Review for Clinical Replacement** *(Subsystem repeat failure threshold exceeded; document for decommissioning review)*
* **Misdiagnosis Traps**: Identifies false technician assumptions (e.g., replacing platen when door latch hook is loose; replacing wireless card when TLS certificate expired).
* **Clinical Safety Lockout Mandate**: Restricts pump release until Performance Verification Testing (PVT) and electrical safety ground tests pass.

### 4.6. BMET Conversational Consultation Console
* Provides natural language lookup for calibrated tolerances, fluid specs, battery discharge curves, and torque matrices.
* Features one-click action buttons: *"Open in OEM Service Manual"* and *"Open in Full Diagnostic Engine"*.

---

## 5. User Flow (Step-by-Step Interaction)

The core diagnostic workflow follows an end-to-end loop:  
**User Action &rarr; AI Processing Action &rarr; User Receives**

```
[BMET User Action]             [Fault Finder AI Action]             [BMET User Receives]
==================             ========================             ====================
1. Enters Asset ID   ------>   • Searches 210-asset registry  ---->  • Auto-fills FW & Facility
   & Intake Details            • Cross-checks text vs. code          • Conflict warning if mismatch
                               • Detects vague input                 • Triggers Triage Mode if code=NONE

2. Clicks Run        ------>   • Scans 641 historical WOs     ---->  • One-line case summary
   Diagnosis                   • Calculates fleet baseline           • Firmware-adjusted ranking (n>=10)
                               • Detects firmware anomalies          • Cause-specific repair steps
                               • Computes repeat come-backs          • Come-back empirical count
                               • Evaluates potential savings         • Potential savings banner ($ saved)
                               • Finds fallback part for #2          • "If this fails, next part" card
                               • Checks 12-month repeat repairs      • Chronic escalation alert (>=3)

3. Inspects OEM      ------>   • Maps error to manual database ----> • 4-pillar OEM reference card
   Service Manual              • Matches parts to diagram pins       • Exact section & page ranges
                               • Retrieves driver bit & torque       • Exploded diagram with pin highlight
                                                                     • Fastener torque specs (in-lbs)

4. Performs Repair   ------>   • References PVT tolerances    ---->  • Pass/fail calibrated thresholds
   & Verification              • Enforces electrical safety          • Ground impedance limits
                               • Generates closing summary           • Formatted documentation report
```

### Detailed Flow Walkthrough

#### Step 1: Intake Parameter Submission
* **User Action**:
  - The technician selects the **Device Model** (`LVP-X1` or `SYR-X1`).
  - Technician types into the **Asset ID** field (e.g., types `"LV-1010"`).
  - Technician selects an **Error Code** (e.g., `E-102`, `E-601`, or `NONE`).
  - Technician enters the **Reported Problem** text from the nursing unit ticket (e.g., *"Occlusion alarm with no kink in tubing"*).
  - *(Optional)* Technician enters bench observation notes (e.g., *"Latch pawl worn"*).
* **AI Action**:
  - Validates the Asset ID against 210 registered devices.
  - Automatically loads the registered firmware release and hospital facility.
  - Compares the clinical problem description against the selected error code and model.
* **User Receives**:
  - Auto-populated form fields (`Firmware: 3.2`, `Facility: Facility-North`).
  - Asset status indicator (`"210 assets loaded"` or `"Asset not found"`).
  - Immediate visual feedback: If text contradicts the code, a yellow warning banner appears:  
    `⚠️ Check intake: description and error code don't match`.

#### Step 2: Intake Verification or Triage Handling
* **Scenario A (Specific Error Code Present)**:
  - System advances directly to the evidence engine in Step 3.
* **Scenario B (Vague Input / Code `NONE`)**:
  - **User Action**: Technician inputs a vague phrase like *"pump broke"* with code `NONE`.
  - **AI Action**: Detects insufficient clinical data; triggers the Triage Mode state machine.
  - **User Receives**:
    - High-visibility banner: *"TRIAGE MODE: Not enough information to diagnose — complete intake first"*.
    - Rapid `<10 Minute Physical Intake Checklist` (power-on self test, event log review, battery drop test, set reproduction).
    - Empirical failure distribution for un-coded breakdowns (e.g., Door Latch 38%, Sensor Offset 28%, Fluid Ingress 18%).
    - 4 targeted questions to query the floor nursing staff.

#### Step 3: Diagnostic Likelihood Ranking & Anomaly Evaluation
* **User Action**: Technician clicks to generate / update diagnosis.
* **AI Action**:
  - Filters 641 historical records by device model and error code to produce the fleet baseline probability ranking.
  - Analyzes the specific asset's firmware version. If the subset has $n \ge 10$ records with an alternative top cause, it computes the adjusted ranking.
  - Audits the trailing 12-month work order history for the asset ID. If $\ge 3$ repairs exist on the same subsystem, it triggers the clinical escalation lockout.
  - Programmatically counts historical repair records where cleaning or minor adjustment failed within 30 days.
* **User Receives**:
  - **Case Summary Bar**: One-line standardized summary with a *"Copy Report"* button.
  - **Chronic Escalation Alert** *(if $\ge 3$ repairs in 12m)*: Red lockout commanding leadership decommissioning review.
  - **Firmware-Adjusted Ranking Layer** *(if $n \ge 10$ anomaly)*: Blue highlight card displayed *above* baseline (e.g., *"Firmware 3.2 adjusted, n=12: Firmware defect 42%, Module 33%, Certificate 25%"*).
  - **Fleet Baseline Ranking**: Ranked likelihood bars with percentage shares, work order counts, and historical root cause tags.

#### Step 4: Action Plan, Cost Optimization & Component Forecasting
* **User Action**: Technician reviews the recommended resolution strategy.
* **AI Action**:
  - Matches the top root cause to verified repair steps in `troubleshooting_guide.md`.
  - Determines whether the top cause requires a physical catalog part.
  - Calculates potential cost savings and lead time avoidance if a $0 fix outranks a replacement part.
  - Retrieves the part details for the #2 ranked root cause as a contingency fallback.
* **User Receives**:
  - **Cause-Specific Repair Steps**: Exact procedural steps (e.g., *"Update firmware to 4.0; 24-hour network soak test"*).
  - **Empirical Come-Back Warning**: *"Cleaning did not hold in 5 of 25 cases (3 → driver head, 2 → flange switch)"*.
  - **Potential Savings Banner**: *"✨ Potential savings: Firmware update first — avoids $295 part and 10-day lead time"*.
  - **"If this fails, next part:" Card**: Complete part card for the #2 cause with Part Number, Cost, Stock, Lead Time, and direct diagram link.
  - **Required Calibrations & Post-Repair Tests**: Checklists for required re-calibrations and functional verifications.

#### Step 5: OEM Service Manual Routing & Physical Teardown
* **User Action**:
  - Technician reviews the 4-pillar OEM Reference Card on the diagnostic report.
  - Technician clicks *"Open in Service Manual"*, *"Jump to §4.2"*, *"View Steps"*, or *"Diagram & Callouts →"*.
  - Technician clicks a diagram callout button (e.g., `Figure 6-1 (#4)`) in the parts table or fallback card.
* **AI Action**:
  - Directs the application to the **OEM Service Manual** workspace.
  - Automatically navigates to the target manual section or diagram (`Figure 6-1`, `6-2`, `6-3`, or `6-4`).
  - Expands the relevant procedural accordion and scrolls to the exact paragraph.
  - In Diagram mode, activates and highlights the target numbered callout pin on the vector schematic.
* **User Receives**:
  - Full procedural disassembly guide with **Warnings**, **Cautions**, and required tools (e.g. Torx T8/T10).
  - Explicit **Fastener Torque Values** (e.g., `Torx T8: 4.2 in-lbs / 0.47 N·m`).
  - Interactive SVG vector diagram displaying component orientation, part numbers, unit prices, live stock, and teardown cross-links.

#### Step 6: Post-Repair Verification & Service Sign-Off
* **User Action**: Technician completes physical repair/recalibration and performs quality checks.
* **AI Action**:
  - Evaluates entered post-repair telemetry against OEM PVT tolerances (Section 3).
  - Formats standard CMMS closing documentation including root cause, corrective actions, and parts consumed.
* **User Receives**:
  - Calibrated pass/fail specifications:
    - *LVP-X1 Flow Accuracy*: $\pm 5\%$ gravimetrically at 25 and 125 mL/hr.
    - *SYR-X1 Flow Accuracy*: $\pm 2\%$ gravimetrically at 5 and 50 mL/hr.
    - *Occlusion Alarm Trip*: $10 \pm 2\text{ psi}$ within 60 seconds.
    - *Electrical Safety*: Ground wire resistance $< 0.1\ \Omega$, chassis leakage current $< 100\ \mu\text{A}$.
  - Formatted text report ready for clipboard export into hospital CMMS work order records (Nuvolo / ServiceNow / AIMS).
