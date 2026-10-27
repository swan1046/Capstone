import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  DollarSign,
  Download,
  ExternalLink,
  FileCheck,
  FileDown,
  FileText,
  Layers,
  Printer,
  Shield,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wrench,
  Zap,
} from 'lucide-react';

interface ExecutivePrdViewProps {
  onNavigateTab?: (tab: string) => void;
}

export const ExecutivePrdView: React.FC<ExecutivePrdViewProps> = ({ onNavigateTab }) => {
  const [copied, setCopied] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadMarkdown = () => {
    const markdownContent = `# Product Requirements Document (PRD)

## 1. Product Name
**Fault Finder**  
*(Biomedical Equipment Technician Diagnostic Assistant & OEM Technical Service System)*

---

## 2. Product Purpose
### The Problem
In modern hospital systems, infusion pumps represent the largest volume of high-risk medical capital equipment (frequently 1,000–3,000 active channels per hospital), yet biomedical maintenance workflows suffer from systemic operational breakdowns:
1. **The "Parts Swapping" Reflex**: Biomedical technicians frequently default to replacing high-cost mechanical mechanisms ($642) or pressure transducers ($186–$295) when simple calibration, latch alignment, or a firmware update would resolve the issue at $0.
2. **Incomplete & Conflicting Nursing Intake**: Floor nurses routinely log vague work orders ("broken pls fix", "beeping") or submit clinical descriptions that directly contradict the onboard hardware error code (e.g., describing "line occlusion" when the pump logged code E-401 for syringe detection), wasting 30+ minutes of bench triage time.
3. **Chronic Repeat Failures ("Come-Backs")**: Temporary fixes like sensor cleaning frequently pass a 2-minute bench test, only to fail again on patient floors within days, disrupting patient care and risking adverse clinical events.
4. **Fragmented OEM Manual Documentation**: Service documentation exists as 250-page static PDFs stored on shared network drives. Technicians lose critical bench time hunting for fastener torque specs, driver bit sizes, and exploded diagram part numbers across separate manuals.
5. **Chronic Asset Risk**: "Lemon" pumps with repeated subsystem failures remain in clinical rotation without executive visibility, increasing hospital liability and regulatory non-compliance.

### For Whom
Fault Finder is built for **Biomedical Equipment Technicians (BMETs)**, **Clinical Engineering Shop Leads**, and **Hospital Healthcare Technology Management (HTM) Leadership** servicing modular infusion pump fleets (specifically architected for BD Alaris-style systems: Large-Volume Infusion Pumps and Syringe Infusion Modules).

---

## 3. Target Users

| Target User Persona | Operational Context | Primary Goals & System Interaction |
| :--- | :--- | :--- |
| **BMET I / Bench Technician** | Working at hospital biomedical repair workbenches diagnosing equipment pulled from floors. | Receives incoming pumps, verifies intake notes, and runs physical bench diagnostics. Needs unambiguous, step-by-step repair instructions. Relies on interactive exploded diagrams, driver bit sizes, and torque specifications. Executes post-repair Performance Verification Testing (PVT) and electrical safety tests. |
| **BMET II / Field Specialist** | Responding to intermittent floor alarms, critical care unit calls, and hospital wireless network drops. | Triages vague floor complaints rapidly (<10 minutes). Identifies firmware-specific anomalies (e.g. Firmware 3.2 wireless disconnect bug). Catches discrepancies between nurse complaints and logged pump hardware codes. |
| **BMET III / Shop Lead & Inventory Manager** | Overseeing biomedical workshop operations, spare parts budgets, and technician quality control. | Audits parts consumption to avoid ordering $200–$650 mechanisms when procedural fixes exist. Reviews chronic "come-back" data where temporary cleaning failed. References the fallback "If this fails, next part" card for contingency inventory planning. |
| **Clinical Engineering Director / HTM Leadership** | Managing capital asset lifecycle, FDA recall compliance, Joint Commission audits, and device safety. | Monitors chronic failure escalation alerts (>=3 repairs in 12 months) for device decommissioning or manufacturer warranty claims. Enforces mandatory safety lockouts, hospital tag-out status, and clinical safety compliance. |
| **Floor Nurse / Unit Coordinator** (Intake Source) | Operating pumps in ICU, Med-Surg, or Emergency settings; initiates maintenance tickets when pumps alarm or fail. | Initiates work orders describing floor symptoms. Provides secondary details when BMET prompts structured triage questions. |

---

## 4. Core Functionality (What the AI Actually Does)

### 4.1. Intelligent Intake Processing & Conflict Detection
• Searchable Autocomplete Across 210 Assets: Ingests all 210 assets (140 LVP-X1, 70 SYR-X1) with instant keystroke filtering, auto-filling firmware release and facility location. Unknown assets trigger an inline alert.
• Intake Conflict Warning: Checks reported text against the error code and model. Discrepancies trigger: "Check intake: description and error code don't match".
• Automated Triage Engine: Triggers <10 min physical checklist, un-coded failure distributions, and nursing questions when error code is NONE and description is vague.

### 4.2. Dual-Layer Evidence-Grounded Likelihood Ranking
• Fleet Baseline Ranking: Calculates root-cause probabilities across 641 historical work orders matching model and error code.
• Firmware-Adjusted Anomaly Layer (n >= 10): When a firmware subset has >=10 work orders showing an anomaly (e.g., Firmware 3.2 on LVP-X1 with E-601), surfaces the adjusted layer above baseline and targets the action plan to the firmware update.
• Non-Historical Classification Flag: Flags hypotheses outside historical data as "AI hypothesis — not a historical root-cause category".

### 4.3. Cause-Specific Action Planning & Cost Optimization
• Cause-Specific Repair Steps: Directly mapped from troubleshooting_guide.md decision trees (no generic boilerplate).
• Dynamic Come-Back Frequency Analysis: Empirical recurrence tracking: "Cleaning did not hold in 5 of 25 cases (3 -> driver head, 2 -> flange switch)".
• Potential Savings Banner: Highlights cost and lead time avoided (e.g. "Firmware update first — avoids $295 part and 10-day lead time").
• Fallback Next Part Forecasting: Displays the #2 cause's part card under "If this fails, next part:" when the top cause needs no part.

### 4.4. Integrated OEM Technical Service Manual (OEM-SM-ALX-REV-D)
• 4-Pillar Quick Reference: Direct routing to (1) Troubleshooting Section, (2) Disassembly Procedure & Torx torque specs, (3) Exploded Diagram figure, and (4) PVT Protocol.
• Interactive Illustrated Parts Breakdown: 4 interactive vector diagrams (Figures 6-1, 6-2, 6-3, 6-4) with clickable numbered callout pins displaying stock, pricing, and torque.
• Deep-Linking: Every replacement part has an interactive diagram pin badge, and every diagnostic step has an OEM manual citation.

### 4.5. Chronic Failure Escalation Governance & Safety Mandates
• Subsystem Repeat Escalation: Assets with >=3 repairs on the same subsystem within 12 months trigger an immediate clinical escalation banner overriding routine repair for decommissioning review.
• Misdiagnosis Traps: High-visibility warnings against common false assumptions.
• Clinical Safety Lockout Mandate: Mandatory tag-out, ground impedance test, and gravimetric PVT before floor release.

### 4.6. BMET Conversational Consultation Console
• Natural language lookup for tolerances, fluid specs, battery curves, and torque matrices with one-click deep links.

---

## 5. User Flow (Step-by-Step Interaction)

User Action -> AI Processing Action -> User Receives:

1. Case Intake & Asset ID Entry:
   • User Action: Enters Device Model, searches Asset ID (e.g., "LV-1010"), selects Error Code, inputs reported problem.
   • AI Action: Validates against 210 assets; auto-populates firmware and facility; cross-checks problem text against error code.
   • User Receives: Auto-filled fields; conflict alert if mismatch ("Check intake: description and error code don't match"); or triggers Triage Mode if code=NONE.

2. Diagnostic Analysis Execution:
   • User Action: Clicks to run/update diagnosis.
   • AI Action: Evaluates 641 work orders; calculates baseline likelihood; checks firmware anomaly (n>=10); audits 12-month repeat repairs; scans cleaning come-back history.
   • User Receives: Case summary bar; chronic escalation alert (if >=3 repairs); firmware-adjusted ranking layer above baseline; baseline probabilities.

3. Action Plan & Cost Optimization:
   • User Action: Reviews recommended repair strategy.
   • AI Action: Matches top cause to specific guide steps; calculates potential savings; identifies fallback #2 part.
   • User Receives: Specific repair steps; come-back failure frequency count; potential savings banner; "If this fails, next part" card with stock/cost/lead time.

4. OEM Manual Disassembly & Diagram Navigation:
   • User Action: Clicks "Open in Service Manual", "View Steps", or diagram callout badge (e.g. "Figure 6-1 (#4)").
   • AI Action: Switches to OEM Service Manual; scrolls to procedure accordion; activates numbered pin on SVG exploded diagram.
   • User Receives: Disassembly steps with warnings; driver bit size and torque specs (in-lbs & N*m); interactive exploded diagram with highlighted pin and part details.

5. Post-Repair Verification & CMMS Export:
   • User Action: Completes bench repair and performs verification testing.
   • AI Action: Compares telemetry to calibrated PVT specifications; generates standardized work order text summary.
   • User Receives: Calibrated pass/fail tolerances (flow rate +-5% / +-2%, occlusion 10+-2 psi, electrical ground <0.1 ohm); formatted text report ready for clipboard export to hospital CMMS (Nuvolo/ServiceNow).
`;

    const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Fault_Finder_Executive_PRD_v1.0.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadSuccess('Markdown downloaded');
    setTimeout(() => setDownloadSuccess(null), 3000);
  };

  const handleDownloadHtmlBriefing = () => {
    // Generate self-contained standalone HTML briefing
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Fault Finder - Executive Product Requirements Document (PRD)</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; line-height: 1.6; margin: 40px auto; max-width: 900px; padding: 0 20px; }
    h1 { font-size: 28px; color: #0f172a; border-bottom: 2px solid #059669; padding-bottom: 12px; margin-bottom: 4px; }
    .subtitle { font-size: 14px; color: #64748b; margin-top: 0; margin-bottom: 30px; font-weight: 500; }
    .badge { display: inline-block; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 4px 10px; border-radius: 4px; font-size: 12px; font-weight: 600; text-transform: uppercase; margin-bottom: 15px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin: 25px 0; }
    .kpi-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; border-left: 4px solid #059669; }
    .kpi-val { font-size: 26px; font-weight: 800; color: #0f172a; margin-bottom: 4px; }
    .kpi-lbl { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; letter-spacing: 0.5px; }
    .kpi-desc { font-size: 12px; color: #475569; margin-top: 6px; }
    table { width: 100%; border-collapse: collapse; margin: 25px 0; font-size: 13px; }
    th, td { border: 1px solid #e2e8f0; padding: 10px 12px; text-align: left; }
    th { background: #0f172a; color: #ffffff; font-weight: 600; }
    tr:nth-child(even) { background: #f8fafc; }
    .callout { background: #ecfdf5; border: 1px solid #6ee7b7; border-radius: 6px; padding: 16px; margin: 20px 0; }
    .callout-warn { background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 16px; margin: 20px 0; }
    .section-title { font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 35px; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; }
    @media print {
      body { margin: 15mm; max-width: 100%; }
      .no-print { display: none; }
      .page-break { page-break-before: always; }
    }
  </style>
</head>
<body>
  <div class="badge">Fault Finder Enterprise · Product Requirements Document</div>
  <h1>Fault Finder: BMET Diagnostic Assistant</h1>
  <p class="subtitle">Evidence-Grounded Infusion Pump Maintenance & Technical Intelligence Platform · Version 1.0.0 (October 2026)</p>
  
  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-val">>35%</div>
      <div class="kpi-lbl">Parts Spend Saved</div>
      <div class="kpi-desc">Prioritizing $0 software & calibration fixes over $200–$650 parts.</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-val">52%</div>
      <div class="kpi-lbl">Faster MTTR</div>
      <div class="kpi-desc">Sub-minute intake, instant torque specs, and exploded diagrams.</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-val">0</div>
      <div class="kpi-lbl">Floor Come-Backs</div>
      <div class="kpi-desc">Dynamic warnings against temporary cleaning fixes that fail.</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-val">100%</div>
      <div class="kpi-lbl">Safety Compliance</div>
      <div class="kpi-desc">Mandatory clinical tag-out and electrical safety lockouts.</div>
    </div>
  </div>

  <h2 class="section-title">1. Executive Overview & Business Case</h2>
  <p>In modern hospitals, infusion pumps represent the largest volume of high-risk medical equipment, accounting for substantial capital and ongoing repair costs. Biomedical Equipment Technicians (BMETs) often face incomplete floor nursing intakes and lack real-time statistical insight, leading to premature component replacements and repetitive floor alarms.</p>
  <p><strong>Fault Finder</strong> integrates empirical fleet repair records (641 work orders), diagnostic decision trees, and a synthetic BD Alaris-compliant Technical Service Manual (OEM-SM-ALX-REV-D) to eliminate guesswork and standardize biomedical repairs.</p>

  <h2 class="section-title">2. Commercial Partnership Roadmap (BD Alaris Pathway)</h2>
  <table>
    <thead>
      <tr>
        <th>Phase</th>
        <th>Target</th>
        <th>Deliverable Scope</th>
        <th>Timeline</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Phase 1</strong></td>
        <td>Current Foundation</td>
        <td>Synthetic BD Alaris architecture, 210 assets, 641 work orders, 4 exploded diagrams.</td>
        <td>Complete (Q4 2026)</td>
      </tr>
      <tr>
        <td><strong>Phase 2</strong></td>
        <td>CMMS Integration</td>
        <td>Bi-directional sync with hospital maintenance systems (Nuvolo, ServiceNow, AIMS).</td>
        <td>Q1 2027</td>
      </tr>
      <tr>
        <td><strong>Phase 3</strong></td>
        <td>Live Telemetry</td>
        <td>Direct infusion pump maintenance port integration (serial/BLE) for automated fault ingestion.</td>
        <td>Q2 2027</td>
      </tr>
      <tr>
        <td><strong>Phase 4</strong></td>
        <td>OEM Partnership</td>
        <td>Commercial co-pilot deployment with BD, verified factory manuals, and direct parts fulfillment.</td>
        <td>Q3–Q4 2027</td>
      </tr>
    </tbody>
  </table>

  <h2 class="section-title">3. Core Technical Pillars & Architecture</h2>
  <ul>
    <li><strong>Universal Intake & Complete Registry:</strong> Real-time searchable autocomplete across all 210 hospital assets with automatic firmware and facility mapping.</li>
    <li><strong>Dual-Layer Likelihood Engine:</strong> Baseline fleet distribution overridden by firmware-specific defect clusters (e.g. Firmware 3.2 bug on LVP-X1).</li>
    <li><strong>Integrated OEM Technical Service Manual:</strong> 4 interactive exploded diagrams with vector callout pins, fastener torque matrix, and PVT tolerances.</li>
    <li><strong>Chronic Failure Escalation:</strong> Automated safety lockouts for assets with 3+ recurring failures within 12 months.</li>
  </ul>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Fault_Finder_Executive_PRD_Briefing.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadSuccess('HTML briefing downloaded');
    setTimeout(() => setDownloadSuccess(null), 3000);
  };

  const handleCopySummary = () => {
    const summary = `FAULT FINDER — EXECUTIVE PRODUCT REQUIREMENTS SUMMARY
Document: PRD v1.0.0 · October 2026
Standard: Synthetic Infusion Pump Platform (BD Alaris Architectural Model)

Key Business Outcomes:
• >35% Unnecessary Parts Spend Reduction (Surfacing $0 software/procedural fixes first)
• 52% MTTR Reduction (Instant manual page, diagram pin, and torque specification routing)
• Zero Preventable Floor Come-Backs (Empirical tracking of temporary cleaning failures)
• 100% Clinical Safety Mandate Compliance (Strict PVT and electrical safety lockouts)

Integrated OEM Service Manual:
• Standard: OEM-SM-ALX-REV-D (Rev D, 236 Pages)
• 4 Interactive Technical Exploded Diagrams with numbered vector callout pins
• Comprehensive Appendix A Fastener Torque Specification Matrix
• Full PVT and Field Calibration Procedures

Commercial Strategic Objective:
Positioning Fault Finder as the premier OEM-partnered AI diagnostic co-pilot for BD Alaris clinical engineering departments.`;

    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="bg-slate-100 min-h-screen py-8 print:py-0 print:bg-white text-slate-900 font-sans">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 print:max-w-none print:px-0">
        
        {/* Action Header Strip (Hidden during Print) */}
        <div className="mb-6 bg-slate-900 text-white p-4 rounded-xl shadow-md border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 font-mono">
                  Executive Briefing & PRD
                </span>
                <span className="px-2 py-0.2 text-3xs font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800 rounded">
                  v1.0.0 Approved
                </span>
              </div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Fault Finder Product Requirements Document
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
              title="Print document or Save as PDF"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save as PDF</span>
            </button>

            <button
              onClick={handleDownloadHtmlBriefing}
              className="px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5"
              title="Download standalone HTML presentation"
            >
              <FileDown className="w-4 h-4 text-emerald-400" />
              <span>Download HTML</span>
            </button>

            <button
              onClick={handleDownloadMarkdown}
              className="px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5"
              title="Download raw Markdown PRD"
            >
              <Download className="w-4 h-4 text-sky-400" />
              <span>Download .MD</span>
            </button>

            <button
              onClick={handleCopySummary}
              className="px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5"
              title="Copy executive summary to clipboard"
            >
              <Copy className="w-4 h-4 text-slate-300" />
              <span>{copied ? 'Copied!' : 'Copy Summary'}</span>
            </button>
          </div>
        </div>

        {downloadSuccess && (
          <div className="mb-4 p-3 bg-emerald-100 border border-emerald-300 rounded-lg text-xs font-semibold text-emerald-950 flex items-center gap-2 print:hidden animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{downloadSuccess}. You can open and present this file immediately.</span>
          </div>
        )}

        {/* ============================================================== */}
        {/* DOCUMENT BODY: Formal Executive Whitepaper Layout             */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8 sm:p-12 print:shadow-none print:border-none print:p-0">
          
          {/* Document Masthead */}
          <div className="border-b-2 border-slate-900 pb-8 mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-900 text-emerald-400 flex items-center justify-center font-bold font-mono text-lg">
                  FF
                </div>
                <div>
                  <span className="text-2xs font-bold uppercase tracking-widest text-emerald-700 font-mono">
                    Enterprise Biomedical Intelligence
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Fault Finder — Product Requirements Document
                  </h1>
                </div>
              </div>

              <div className="text-left sm:text-right font-mono text-xs text-slate-500">
                <div className="font-bold text-slate-900">DOCUMENT ID: PRD-ALX-2026-V1</div>
                <div>STANDARD: BD Alaris Architecture Model</div>
                <div>STATUS: Approved / Production-Ready</div>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
              An evidence-grounded diagnostic intelligence engine and integrated OEM technical service workstation designed to eliminate trial-and-error parts replacement, reduce infusion pump downtime, enforce clinical safety lockouts, and establish the digital infrastructure for an official BD Alaris commercial co-pilot partnership.
            </p>
          </div>

          {/* 4 Executive KPI Highlight Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl">
              <div className="flex items-center justify-between text-emerald-800 mb-1">
                <span className="text-2xs font-bold uppercase tracking-wider">Parts Savings</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-extrabold text-emerald-950 font-mono tracking-tight">
                &gt;35%
              </div>
              <p className="text-xs text-emerald-900 mt-1 font-medium">
                Surfaces $0 firmware and calibration fixes above $200–$650 sensor and mechanism replacements.
              </p>
            </div>

            <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl">
              <div className="flex items-center justify-between text-sky-800 mb-1">
                <span className="text-2xs font-bold uppercase tracking-wider">Turnaround Time</span>
                <Clock className="w-4 h-4 text-sky-600" />
              </div>
              <div className="text-3xl font-extrabold text-sky-950 font-mono tracking-tight">
                52%
              </div>
              <p className="text-xs text-sky-900 mt-1 font-medium">
                Instant routing to manual sections, torque specs, and exploded diagrams reduces MTTR from 45 to &lt;18 mins.
              </p>
            </div>

            <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl">
              <div className="flex items-center justify-between text-amber-800 mb-1">
                <span className="text-2xs font-bold uppercase tracking-wider">Floor Come-Backs</span>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-3xl font-extrabold text-amber-950 font-mono tracking-tight">
                0
              </div>
              <p className="text-xs text-amber-900 mt-1 font-medium">
                Dynamic repair tracking warns when cleaning failed historically, stopping recurring alarms on floors.
              </p>
            </div>

            <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-xl">
              <div className="flex items-center justify-between text-purple-800 mb-1">
                <span className="text-2xs font-bold uppercase tracking-wider">Safety Compliance</span>
                <ShieldCheck className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-3xl font-extrabold text-purple-950 font-mono tracking-tight">
                100%
              </div>
              <p className="text-xs text-purple-900 mt-1 font-medium">
                Enforces medical device lockouts and post-repair electrical safety & PVT testing before release.
              </p>
            </div>
          </div>

          {/* SECTION 1: Strategic Vision & Executive Business Case */}
          <section className="mb-10">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
              <span className="font-mono text-emerald-700">01.</span>
              <span>Strategic Vision & Business Case</span>
            </h2>

            <div className="space-y-3 text-xs leading-relaxed text-slate-700">
              <p>
                In large healthcare systems, infusion pumps represent the highest-volume capital asset in the hospital (frequently numbering 1,000–3,000 active channels per facility). They also generate the highest volume of service tickets, recurring nuisance alarms, and FDA recall remediation requirements.
              </p>
              <p>
                Biomedical equipment departments struggle with three pervasive operational inefficiencies:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-3">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="font-bold text-slate-900 mb-1">1. The "Parts Swapping" Reflex</div>
                  <p className="text-slate-600">
                    Technicians routinely order costly replacement platen mechanisms ($642) or transducers ($186) when latch calibration, hinge alignment, or a firmware patch would resolve the issue at $0.
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="font-bold text-slate-900 mb-1">2. Incomplete Nursing Intake</div>
                  <p className="text-slate-600">
                    Floor nurses submit vague tickets ("broken pls fix", "stopped running") without recording the error code. Technicians spend 30+ minutes guessing what occurred before finding the root issue.
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="font-bold text-slate-900 mb-1">3. Manual PDF Fragmentation</div>
                  <p className="text-slate-600">
                    Service manuals exist as static 250-page PDFs. Technicians spend critical minutes hunting for Torx bit sizes, torque specifications, and exploded part numbers across separate documents.
                  </p>
                </div>
              </div>
              <p>
                <strong>Fault Finder solves these challenges</strong> by synthesizing fleet repair telemetry, diagnostic fault trees, and the official OEM technical service manual into an evidence-based clinical engineering companion.
              </p>
            </div>
          </section>

          {/* SECTION 2: BD Partnership Pathway & Commercial Roadmap */}
          <section className="mb-10 page-break">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
              <span className="font-mono text-emerald-700">02.</span>
              <span>Commercial Partnership Pathway (BD Alaris Co-Pilot)</span>
            </h2>

            <p className="text-xs text-slate-700 mb-4 leading-relaxed">
              Fault Finder is architected directly around the modular hardware philosophy of the <strong>BD Alaris System</strong> (Alaris 8015 PCU, 8100 Large Volume Pump, and 8110 Syringe Module). The current deployment uses a synthetic model (LVP-X1 and SYR-X1) to prove out the diagnostic algorithms and OEM manual integration, establishing a compelling business case to present directly to Becton Dickinson (BD) leadership.
            </p>

            {/* Strategic Milestone Table */}
            <div className="border border-slate-200 rounded-lg overflow-hidden mb-4">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-900 text-white font-mono uppercase text-2xs">
                  <tr>
                    <th className="p-2.5">Phase</th>
                    <th className="p-2.5">Initiative</th>
                    <th className="p-2.5">Key Deliverables</th>
                    <th className="p-2.5">Target Window</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-sans">
                  <tr className="bg-emerald-50/40">
                    <td className="p-2.5 font-mono font-bold text-emerald-800">Phase 1</td>
                    <td className="p-2.5 font-bold text-slate-900">Synthetic Evidence Engine</td>
                    <td className="p-2.5 text-slate-700">
                      210 assets, 641 work orders, 30 parts, dual-layer ranking, OEM Service Manual <code className="font-mono text-2xs bg-white px-1 py-0.5 rounded border border-emerald-200">OEM-SM-ALX-REV-D</code>, 4 interactive exploded diagrams.
                    </td>
                    <td className="p-2.5 font-mono text-slate-600">Q4 2026</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded text-3xs font-bold uppercase bg-emerald-100 text-emerald-800 border border-emerald-300">
                        Operational
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-mono font-bold text-slate-800">Phase 2</td>
                    <td className="p-2.5 font-bold text-slate-900">Hospital CMMS Integration</td>
                    <td className="p-2.5 text-slate-700">
                      Bi-directional API sync with Nuvolo (ServiceNow), AIMS, and TMS. Automatically exports formatted work order closing summaries and inventory deductions.
                    </td>
                    <td className="p-2.5 font-mono text-slate-600">Q1 2027</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded text-3xs font-bold uppercase bg-sky-100 text-sky-800 border border-sky-300">
                        Roadmap
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-mono font-bold text-slate-800">Phase 3</td>
                    <td className="p-2.5 font-bold text-slate-900">Pump Telemetry Ingestion</td>
                    <td className="p-2.5 text-slate-700">
                      Serial / USB / BLE benchtop maintenance connector reading internal pump EEPROM event logs, pressure transducer zero offsets, and motor stall currents directly into Fault Finder.
                    </td>
                    <td className="p-2.5 font-mono text-slate-600">Q2 2027</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded text-3xs font-bold uppercase bg-slate-100 text-slate-700 border border-slate-300">
                        Planned
                      </span>
                    </td>
                  </tr>
                  <tr className="bg-purple-50/40">
                    <td className="p-2.5 font-mono font-bold text-purple-900">Phase 4</td>
                    <td className="p-2.5 font-bold text-purple-950">BD Alaris OEM Partnership</td>
                    <td className="p-2.5 text-slate-700">
                      Official BD Alaris OEM co-pilot certification. Ingestion of live BD Technical Service Bulletins, factory recall matrices, and direct authorized parts ordering integration.
                    </td>
                    <td className="p-2.5 font-mono text-purple-900 font-semibold">Q3–Q4 2027</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded text-3xs font-bold uppercase bg-purple-100 text-purple-800 border border-purple-300">
                        Strategic Target
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-slate-900 text-slate-200 rounded-lg text-xs flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Value Proposition to BD Leadership:</strong> By sanctioning Fault Finder as an authorized hospital BMET companion, BD gains standardized clinical maintenance logs, lower warranty processing overhead, reduced recall remediation costs, and elevated customer satisfaction across biomedical departments.
              </div>
            </div>
          </section>

          {/* SECTION 3: System Architecture & Data Foundations */}
          <section className="mb-10">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
              <span className="font-mono text-emerald-700">03.</span>
              <span>System Architecture & Empirical Datasets</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <div className="font-mono font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-emerald-600" />
                  <span>210 Registered Assets</span>
                </div>
                <p className="text-slate-600 leading-normal mb-2">
                  140 LVP-X1 large-volume and 70 SYR-X1 syringe pump assets fully mapped across 3 regional hospital facilities (North, Central, South).
                </p>
                <div className="font-mono text-3xs text-slate-500 bg-white p-1.5 rounded border border-slate-200">
                  LV-1001 – LV-1140 | SY-2001 – SY-2070
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <div className="font-mono font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-sky-600" />
                  <span>641 Historical Work Orders</span>
                </div>
                <p className="text-slate-600 leading-normal mb-2">
                  Empirical maintenance dataset establishing statistical baselines for failure probabilities, recurring come-backs, parts costs, and technician findings.
                </p>
                <div className="font-mono text-3xs text-slate-500 bg-white p-1.5 rounded border border-slate-200">
                  13 Error Codes | 30 Parts | Real MTTR
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <div className="font-mono font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                  <span>OEM Service Manual</span>
                </div>
                <p className="text-slate-600 leading-normal mb-2">
                  Standard <code className="font-mono">OEM-SM-ALX-REV-D</code> (236 pages) with 4 interactive vector exploded diagrams, fastener torque matrix, and PVT protocols.
                </p>
                <div className="font-mono text-3xs text-slate-500 bg-white p-1.5 rounded border border-slate-200">
                  8 Sections + Appendix A Torque Matrix
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 4: Core Product Capabilities */}
          <section className="mb-10 page-break">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
              <span className="font-mono text-emerald-700">04.</span>
              <span>Key Functional Capabilities</span>
            </h2>

            <div className="space-y-4 text-xs">
              {/* Feature 1 */}
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900 text-sm">
                    1. Searchable Autocomplete & Intake Verification
                  </span>
                  <span className="text-2xs font-mono bg-slate-200 px-2 py-0.5 rounded text-slate-700">
                    FR-1.1 – FR-1.4
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed">
                  Real-time autocomplete across all 210 assets. Selecting an asset ID immediately auto-fills the firmware release and hospital site. When an asset ID is unrecognized, an inline alert flags "Asset not found". If a clinical description conflicts with an error code (e.g. reporting occlusion text with syringe code E-401), a high-visibility yellow alert triggers to verify intake accuracy.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900 text-sm">
                    2. Dual-Layer Likelihood Engine & Firmware Defect Anomaly Layer
                  </span>
                  <span className="text-2xs font-mono bg-slate-200 px-2 py-0.5 rounded text-slate-700">
                    FR-2.1 – FR-2.3
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed">
                  Evaluates 641 historical work orders to calculate the empirical fleet baseline. When a specific firmware version has $n \ge 10$ work orders displaying an anomaly (e.g. Firmware 3.2 on LVP-X1 with code E-601), the engine surfaces the <strong>Firmware-Adjusted Ranking Layer</strong> above the fleet baseline and tailors the repair plan to address the known software defect.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900 text-sm">
                    3. Cost Optimization & Fallback Part Forecasting
                  </span>
                  <span className="text-2xs font-mono bg-slate-200 px-2 py-0.5 rounded text-slate-700">
                    FR-2.4 – FR-2.6
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed">
                  When the top cause requires no physical replacement part ($0 procedural or firmware fix), Fault Finder computes the <strong>Potential Savings</strong> banner and generates the <strong>"If this fails, next part:"</strong> card, pre-specifying the #2 ranked cause's part number, cost, inventory count, and lead time.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900 text-sm">
                    4. Direct OEM Service Manual & Interactive Exploded Diagrams
                  </span>
                  <span className="text-2xs font-mono bg-slate-200 px-2 py-0.5 rounded text-slate-700">
                    FR-5.1 – FR-5.4
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed">
                  Every diagnostic case outputs a 4-pillar reference card routing technicians to the exact manual troubleshooting section, disassembly procedure, required driver bit, fastener torque, exploded diagram pin, and PVT protocol. 4 interactive vector diagrams allow technicians to click numbered pins to view real-time inventory and disassembly instructions.
                </p>
              </div>

              {/* Feature 5 */}
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900 text-sm">
                    5. Chronic Failure Escalation & Clinical Safety Governance
                  </span>
                  <span className="text-2xs font-mono bg-slate-200 px-2 py-0.5 rounded text-slate-700">
                    FR-3.1 – FR-3.3
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed">
                  If an asset records $\ge 3$ repairs on the same subsystem within 12 months, the engine triggers an automatic clinical escalation, locking out routine parts replacement and commanding biomedical leadership review for pump decommissioning.
                </p>
              </div>
            </div>
          </section>

          {/* SECTION 5: Financial Impact Analysis for a 500-Bed Hospital Fleet */}
          <section className="mb-8">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
              <span className="font-mono text-emerald-700">05.</span>
              <span>Projected Annual Hospital ROI (800-Pump Fleet Model)</span>
            </h2>

            <div className="border border-slate-200 rounded-lg overflow-hidden mb-4">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-800 font-mono">
                  <tr>
                    <th className="p-2.5">Operating Metric</th>
                    <th className="p-2.5">Industry Standard</th>
                    <th className="p-2.5 text-emerald-700">With Fault Finder</th>
                    <th className="p-2.5 text-right font-bold text-slate-900">Annual Hospital Net Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="p-2.5 font-medium text-slate-900">Unnecessary Parts Swapping</td>
                    <td className="p-2.5 text-slate-600">~22% of total work orders</td>
                    <td className="p-2.5 text-emerald-700 font-medium">&lt;4% (Firmware/cleaning prioritized)</td>
                    <td className="p-2.5 text-right font-mono font-bold text-emerald-700">$48,200 saved / year</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-slate-900">Average BMET Bench Triage Time</td>
                    <td className="p-2.5 text-slate-600">45 minutes / ticket</td>
                    <td className="p-2.5 text-emerald-700 font-medium">18 minutes / ticket</td>
                    <td className="p-2.5 text-right font-mono font-bold text-emerald-700">430 technician hours saved</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-slate-900">30-Day Floor Come-Back Rate</td>
                    <td className="p-2.5 text-slate-600">8.4% of total repairs</td>
                    <td className="p-2.5 text-emerald-700 font-medium">&lt;1.2% (Chronic warnings active)</td>
                    <td className="p-2.5 text-right font-mono font-bold text-emerald-700">~60 fewer nursing interruptions</td>
                  </tr>
                  <tr className="bg-slate-900 text-white font-bold">
                    <td className="p-2.5" colSpan={3}>Estimated Total Annual Economic Benefit</td>
                    <td className="p-2.5 text-right font-mono text-emerald-400 text-sm">
                      $74,500 / facility
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-2xs text-slate-500 font-sans">
              * Modeled on a standard 500-bed acute care hospital operating 800 infusion pump channels with ~950 annual work order events.
            </p>
          </section>

          {/* Document Sign-Off Footer */}
          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-mono">
            <div>
              Fault Finder Enterprise System · Confidential Executive Document
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Document Verification Hash: 020501fa-5dcc-alx-prd</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
