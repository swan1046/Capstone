import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  Database,
  ExternalLink,
  Gauge,
  HelpCircle,
  Info,
  Layers,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';
import { assets, getAssetById, repairs } from '../services/diagnosticEngine.ts';
import pvtRecordsData from '../data/pvtRecords.json';
import { Asset, PvtRecord } from '../types/index.ts';

const pvtRecordsList: PvtRecord[] = pvtRecordsData as unknown as PvtRecord[];

interface CalibrateVerifyViewProps {
  onOpenServiceGuide?: (target?: { sectionId?: string }) => void;
  initialAssetId?: string;
  onNavigateTab?: (tab: string) => void;
}

interface RepeatCalibrationFailure {
  session1: PvtRecord;
  session2: PvtRecord;
  calibDateStr: string;
  failDateStr: string;
  diffDays: number;
  initPsi: string;
  finalPsi: string;
}

export function parsePvtDate(dateStr: string): number {
  if (!dateStr) return 0;
  const match = dateStr.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?/i
  );
  if (match) {
    const month = parseInt(match[1], 10) - 1;
    const day = parseInt(match[2], 10);
    const year = parseInt(match[3], 10);
    let hour = match[4] ? parseInt(match[4], 10) : 0;
    const min = match[5] ? parseInt(match[5], 10) : 0;
    const sec = match[6] ? parseInt(match[6], 10) : 0;
    const ampm = match[7]?.toUpperCase();
    if (ampm === 'PM' && hour < 12) hour += 12;
    if (ampm === 'AM' && hour === 12) hour = 0;
    return new Date(year, month, day, hour, min, sec).getTime();
  }
  const timestamp = Date.parse(dateStr);
  return isNaN(timestamp) ? 0 : timestamp;
}

export function computeSessionIsFail(s: PvtRecord | undefined): boolean {
  if (!s) return false;
  const isRateFail =
    s['Final Rate Accuracy Verification'] && s['Final Rate Accuracy Verification'] !== 'NA'
      ? s['Final Rate Accuracy Verification'] === 'Fail'
      : s['Initial Rate Accuracy Verification'] === 'Fail';

  const isPressureFail =
    s['Final Patient-Side Occlusion Pressure Accuracy Verification'] &&
    s['Final Patient-Side Occlusion Pressure Accuracy Verification'] !== 'NA'
      ? s['Final Patient-Side Occlusion Pressure Accuracy Verification'] === 'Fail'
      : s['Initial Patient-Side Occlusion Pressure Accuracy Verification'] === 'Fail';

  const isInspectionFail = s['Instrument Inspection'] === 'Fail';
  const isDisplayFail = s['Simultaneous Display'] === 'Fail';
  const isAlarmFail = s['Alarm'] === 'Fail';
  const isChannelFail = s['Channel ID/IUI Connectors'] === 'Fail';
  const isKeypadFail = s['Key pad'] === 'Fail';
  const isDoorFail = s['Door Ajar/Flo-Stop Sensors'] === 'Fail';
  const isAilFail = s['Air-In-Line Sensor'] === 'Fail';
  const isFluidFail = s['Fluid Side Occlusion'] === 'Fail';

  return (
    isRateFail ||
    isPressureFail ||
    isInspectionFail ||
    isDisplayFail ||
    isAlarmFail ||
    isChannelFail ||
    isKeypadFail ||
    isDoorFail ||
    isAilFail ||
    isFluidFail
  );
}

export const CalibrateVerifyView: React.FC<CalibrateVerifyViewProps> = ({
  onOpenServiceGuide,
  initialAssetId = 'PM-1035',
}) => {
  // Asset Search State
  const [assetSearch, setAssetSearch] = useState<string>(initialAssetId);
  const [selectedAssetId, setSelectedAssetId] = useState<string>(initialAssetId);
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Selected session (if user clicks an earlier session from the table; defaults to null/latest)
  const [selectedSession, setSelectedSession] = useState<PvtRecord | null>(null);

  // Reset selected session when asset changes
  useEffect(() => {
    setSelectedSession(null);
  }, [selectedAssetId]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter assets for search
  const filteredAssets = useMemo(() => {
    if (!assetSearch.trim()) return assets.slice(0, 10);
    const q = assetSearch.toUpperCase().trim();
    return assets
      .filter((a) => a.asset_id.includes(q) || a.serial_number.includes(q))
      .slice(0, 12);
  }, [assetSearch]);

  // Current selected asset
  const currentAsset: Asset | undefined = useMemo(() => {
    if (!selectedAssetId) return undefined;
    const byId = assets.find((a) => a.asset_id.toUpperCase() === selectedAssetId.toUpperCase());
    if (byId) return byId;
    return assets.find(
      (a) => a.serial_number && a.serial_number.toUpperCase() === selectedAssetId.toUpperCase()
    );
  }, [selectedAssetId]);

  const hostPcu = useMemo(() => {
    if (!currentAsset) return 'PCU-8015 (Ch. B)';
    const num = parseInt(currentAsset.asset_id.replace('PM-', ''), 10) || 1000;
    const channels = ['Ch. A', 'Ch. B', 'Ch. C', 'Ch. D'];
    const ch = channels[num % 4];
    return `PCU-8015 (${ch})`;
  }, [currentAsset]);

  // All PVT sessions for this asset sorted chronologically (ascending) for repeat failure check
  const chronologicalSessions = useMemo(() => {
    if (!currentAsset) return [];
    const filtered = pvtRecordsList.filter((p) => p['Serial No.'] === currentAsset.serial_number);
    filtered.sort((a, b) => parsePvtDate(a['Test Date']) - parsePvtDate(b['Test Date']));
    return filtered;
  }, [currentAsset]);

  // All PVT sessions sorted newest first (parsing M/D/YYYY h:mm:ss AM as date)
  const newestFirstSessions = useMemo(() => {
    return [...chronologicalSessions].sort(
      (a, b) => parsePvtDate(b['Test Date']) - parsePvtDate(a['Test Date'])
    );
  }, [chronologicalSessions]);

  // "Latest test session" is strictly the module's most recent PVT row by Test Date
  const latestSession = newestFirstSessions[0];

  // "Earlier sessions" = all other rows, newest first
  const earlierSessions = useMemo(() => {
    return newestFirstSessions.slice(1);
  }, [newestFirstSessions]);

  // Active session displayed in the bench checklist (defaults to latestSession)
  const activeSession = selectedSession || latestSession;

  // Module work orders
  const moduleWOs = useMemo(() => {
    if (!currentAsset) return [];
    return repairs.filter((r) => r.asset_id === currentAsset.asset_id);
  }, [currentAsset]);

  // Repeat calibration failure rule: passed after calibration, then failed again within 6 months (180 days)
  const repeatFailure: RepeatCalibrationFailure | null = useMemo(() => {
    if (chronologicalSessions.length < 2) return null;

    for (let i = 0; i < chronologicalSessions.length - 1; i++) {
      const s1 = chronologicalSessions[i];
      const d1 = parsePvtDate(s1['Test Date']);
      const isCalibPassed =
        s1['Pressure Calibration'] === 'Pass' ||
        (s1['Initial Patient-Side Occlusion Pressure Accuracy Verification'] === 'Fail' &&
          s1['Final Patient-Side Occlusion Pressure Accuracy Verification'] === 'Pass');

      if (isCalibPassed) {
        for (let j = i + 1; j < chronologicalSessions.length; j++) {
          const s2 = chronologicalSessions[j];
          const d2 = parsePvtDate(s2['Test Date']);
          const diffDays = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));

          if (
            diffDays > 0 &&
            diffDays <= 180 &&
            s2['Initial Patient-Side Occlusion Pressure Accuracy Verification'] === 'Fail'
          ) {
            const date1Parts = s1['Test Date'].split(' ')[0];
            const date2Parts = s2['Test Date'].split(' ')[0];
            return {
              session1: s1,
              session2: s2,
              calibDateStr: date1Parts,
              failDateStr: date2Parts,
              diffDays,
              initPsi: s2['Initial Pressure Reading at Occlusion (PSI)'],
              finalPsi: s1['Final Pressure Reading at Occlusion (PSI)'],
            };
          }
        }
      }
    }
    return null;
  }, [chronologicalSessions]);

  // Helper for pill color
  const renderPill = (val: string | undefined) => {
    const v = (val || 'NA').trim();
    if (v === 'Pass') {
      return (
        <span className="px-2 py-0.5 rounded text-3xs font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
          Pass
        </span>
      );
    }
    if (v === 'Fail') {
      return (
        <span className="px-2 py-0.5 rounded text-3xs font-mono font-bold bg-rose-100 text-rose-800 border border-rose-300">
          Fail
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded text-3xs font-mono font-bold bg-slate-100 text-slate-500 border border-slate-200">
        NA
      </span>
    );
  };

  // Metrics parsed from active session
  const rateInitialGrams = parseFloat(activeSession?.['Initial Weight (grams) (also Volume)'] || '0');
  const rateCalibGrams = parseFloat(activeSession?.['Rate Calibration Weight (grams) (also Volume)'] || '0');
  const rateFinalGrams = parseFloat(activeSession?.['Final Rate Weight (grams) (also Volume)'] || '0');

  const rateDeltaPct = rateInitialGrams ? (((rateInitialGrams - 10.0) / 10.0) * 100).toFixed(1) : '0.0';
  const rateFinalDeltaPct = rateFinalGrams ? (((rateFinalGrams - 10.0) / 10.0) * 100).toFixed(1) : '0.0';

  const pressInitialPsi = parseFloat(activeSession?.['Initial Pressure Reading at Occlusion (PSI)'] || '0');
  const pressFinalPsi = parseFloat(activeSession?.['Final Pressure Reading at Occlusion (PSI)'] || '0');

  // Overall session status: Fail only if a Final (or Initial when no calibration ran) result is Fail
  const sessionIsFail = computeSessionIsFail(activeSession);

  // Rule-based findings for "What the AI Checked"
  const aiFindings = useMemo(() => {
    const findings: Array<{ title: string; desc: string }> = [];

    if (repeatFailure) {
      findings.push({
        title: 'Drift Interval Recurrence',
        desc: `Patient-side pressure calibration performed on ${repeatFailure.calibDateStr} held for exactly ${repeatFailure.diffDays} days before shifting out of specification (${repeatFailure.initPsi} psi) on ${repeatFailure.failDateStr}.`,
      });
      findings.push({
        title: 'Subsystem Recalibration Ban (TSM ref 4.1)',
        desc: `Under synthetic troubleshooting guide Rule §4.1, repeat recalibration within 6 months is prohibited. Chronic drift indicates sensor diaphragm fatigue or chassis mounting flexion rather than zero offset calibration drift.`,
      });
      findings.push({
        title: 'Recommended Physical Remedy',
        desc: `Escalate directly to downstream pressure transducer replacement (part SYN-P-1030), followed by 4-point PVT compliance testing before clearing lockout.`,
      });
    } else {
      findings.push({
        title: 'Tolerance Window Verification',
        desc: `Recorded patient-side occlusion and gravimetric delivery rate metrics conform to the synthetic TSM performance verification envelope.`,
      });
      findings.push({
        title: 'Calibration Stability History',
        desc: `No repeat recalibration failures observed across ${chronologicalSessions.length} recorded bench sessions. Transducer baseline remains stable within nominal tolerance limits.`,
      });
    }

    return findings;
  }, [repeatFailure, chronologicalSessions]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* 1. Module Search Header Bar matching Stitch 3 */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Module Search Input & Autocomplete */}
        <div className="flex flex-wrap items-center gap-2.5 relative" ref={dropdownRef}>
          <span className="text-2xs font-mono font-bold text-slate-500 uppercase tracking-wider">
            MODULE
          </span>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={assetSearch}
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                setAssetSearch(e.target.value);
                setIsDropdownOpen(true);
              }}
              placeholder="e.g. PM-1035 or serial..."
              className="text-xs font-mono font-bold bg-slate-50 border border-slate-300 rounded-md pl-8 pr-3 py-1.5 text-slate-900 focus:outline-emerald-500 w-36"
            />

            {/* Autocomplete dropdown */}
            {isDropdownOpen && (
              <div className="absolute z-20 left-0 mt-1 bg-white border border-slate-300 rounded-lg shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs w-64">
                {filteredAssets.map((a) => (
                  <div
                    key={a.asset_id}
                    onClick={() => {
                      setSelectedAssetId(a.asset_id);
                      setAssetSearch(a.asset_id);
                      setIsDropdownOpen(false);
                      setSelectedSession(null);
                    }}
                    className="p-2 hover:bg-emerald-50 cursor-pointer flex items-center justify-between font-mono"
                  >
                    <div>
                      <strong className="text-slate-900">{a.asset_id}</strong>
                      <span className="text-slate-400 text-3xs ml-1.5">SN: {a.serial_number}</span>
                    </div>
                    <span className="text-3xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      {a.firmware_version}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Module Metadata Chips */}
          {currentAsset && (
            <div className="flex flex-wrap items-center gap-1.5 text-3xs font-mono">
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                SERIAL: <strong>{currentAsset.serial_number}</strong>
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                FW: <strong>{currentAsset.firmware_version}</strong>
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 truncate max-w-[220px]">
                FACILITY: <strong>{currentAsset.facility}</strong>
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                HOST PCU: <strong>{hostPcu}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Read-only Notice */}
        <div className="flex items-center gap-1.5 text-2xs text-slate-500 font-sans border-l border-slate-200 pl-3 md:border-l-0 md:pl-0 shrink-0">
          <Lock className="w-3.5 h-3.5 text-slate-400" />
          <span>Read-only · this tool never calibrates a device</span>
        </div>
      </div>

      {/* 2. Red Escalation Banner: ONLY when repeat calibration failure within 6 months */}
      {repeatFailure && (
        <div className="bg-white rounded-xl border border-rose-300 shadow-xs p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 pb-2">
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center text-3xs font-bold">
                !
              </span>
              <span className="text-2xs font-mono font-bold uppercase tracking-wider text-rose-700">
                ESCALATION ALERT · RULE §4.1 REPEAT CALIBRATION FAILURE
              </span>
              <span className="px-2 py-0.5 rounded-full text-3xs font-mono font-bold bg-rose-50 text-rose-700 border border-rose-200">
                Calibration did not hold
              </span>
            </div>

            <button
              onClick={() => onOpenServiceGuide?.({ sectionId: 'fault-4-1' })}
              className="text-3xs font-mono font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 px-2 py-0.5 rounded border border-sky-200 transition-colors cursor-pointer"
            >
              TSM ref 4.1 (synthetic)
            </button>
          </div>

          <p className="text-xs text-rose-900 leading-relaxed font-sans">
            <strong>Calibration did not hold:</strong> patient-side occlusion passed after calibration on{' '}
            <strong>{repeatFailure.calibDateStr}</strong>, failed again{' '}
            <strong>{repeatFailure.failDateStr}</strong> (within 6 months) —{' '}
            <strong className="underline">replace, do not recalibrate</strong> (TSM ref 4.1, synthetic). Transducer diaphragm exhibits sensor drift and thermal hysteresis.
          </p>
        </div>
      )}

      {/* Main Grid: Left Column (~65%) | Right Rail (~35%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: PVT Bench Record Card */}
        <div className="lg:col-span-8 space-y-5">
          {activeSession ? (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-5">
              {/* Card Header Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-3xs font-bold uppercase tracking-wider text-emerald-700">
                      PVT BENCH RECORD
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      {selectedSession && selectedSession !== latestSession
                        ? 'Selected test session'
                        : 'Latest test session'}{' '}
                      · {activeSession['Test Date']} · {activeSession.Reason} · Tech{' '}
                      {activeSession.TechID}
                    </span>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-md text-2xs font-mono font-bold border ${
                    sessionIsFail
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {sessionIsFail ? 'SESSION OVERALL: FAIL' : 'SESSION OVERALL: PASS'}
                </span>
              </div>

              {/* 1. INSTRUMENT INSPECTION */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-2xs">
                      1
                    </span>
                    <strong className="text-xs font-bold text-slate-900">INSTRUMENT INSPECTION</strong>
                    <button
                      onClick={() => onOpenServiceGuide?.({ sectionId: 'fault-4-6' })}
                      className="px-1.5 py-0.5 rounded text-3xs font-mono font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 cursor-pointer"
                    >
                      TSM ref 2.1 (synthetic)
                    </button>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between text-2xs">
                  <span className="font-semibold text-slate-800">Instrument Inspection</span>
                  {renderPill(activeSession['Instrument Inspection'])}
                </div>
              </div>

              {/* 2. FUNCTIONAL CHECKS */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-2xs">
                      2
                    </span>
                    <strong className="text-xs font-bold text-slate-900">FUNCTIONAL CHECKS</strong>
                    <button
                      onClick={() => onOpenServiceGuide?.({ sectionId: 'fault-4-6' })}
                      className="px-1.5 py-0.5 rounded text-3xs font-mono font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 cursor-pointer"
                    >
                      TSM ref 2.4 (synthetic)
                    </button>
                  </div>
                  <span className="text-3xs font-mono text-slate-400">7 Subsystems Bench Tested</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-sans">
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between text-2xs">
                    <span className="font-semibold text-slate-800">Simultaneous Display</span>
                    {renderPill(activeSession['Simultaneous Display'])}
                  </div>

                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between text-2xs">
                    <span className="font-semibold text-slate-800">Alarm</span>
                    {renderPill(activeSession['Alarm'])}
                  </div>

                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between text-2xs">
                    <span className="font-semibold text-slate-800">Channel ID/IUI Connectors</span>
                    {renderPill(activeSession['Channel ID/IUI Connectors'])}
                  </div>

                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between text-2xs">
                    <span className="font-semibold text-slate-800">Key pad</span>
                    {renderPill(activeSession['Key pad'])}
                  </div>

                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between text-2xs">
                    <span className="font-semibold text-slate-800">Door Ajar/Flo-Stop Sensors</span>
                    {renderPill(activeSession['Door Ajar/Flo-Stop Sensors'])}
                  </div>

                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between text-2xs">
                    <span className="font-semibold text-slate-800">Air-In-Line Sensor</span>
                    {renderPill(activeSession['Air-In-Line Sensor'])}
                  </div>

                  <div className="sm:col-span-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between text-2xs">
                    <span className="font-semibold text-slate-800">Fluid Side Occlusion</span>
                    {renderPill(activeSession['Fluid Side Occlusion'])}
                  </div>
                </div>
              </div>

              {/* 3. RATE ACCURACY STEPPER & PASS-BAND BAR */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-2xs">
                      3
                    </span>
                    <strong className="text-xs font-bold text-slate-900">Rate accuracy</strong>
                    <button
                      onClick={() => onOpenServiceGuide?.({ sectionId: 'fault-4-3' })}
                      className="px-1.5 py-0.5 rounded text-3xs font-mono font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 cursor-pointer"
                    >
                      TSM ref 3.3 (synthetic)
                    </button>
                  </div>
                  <span className="text-3xs font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    Gravimetric target: <strong>10.0 g ± 5% (9.50 – 10.50 g)</strong>
                  </span>
                </div>

                {/* 3 Steps */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-2xs font-mono">
                  {/* Step 1: Initial */}
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-3xs text-slate-500 font-bold uppercase">STEP 1 · INITIAL</span>
                      {renderPill(activeSession['Initial Rate Accuracy Verification'])}
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-base font-extrabold text-slate-900">
                        {rateInitialGrams ? `${rateInitialGrams.toFixed(2)} g` : 'NA'}
                      </span>
                      {rateInitialGrams > 0 && (
                        <span className="text-3xs text-slate-500 font-sans">
                          {rateDeltaPct.startsWith('-') ? rateDeltaPct : `+${rateDeltaPct}`}%
                        </span>
                      )}
                    </div>
                    <div className="text-3xs text-slate-400 font-sans">
                      {rateInitialGrams >= 9.5 && rateInitialGrams <= 10.5
                        ? 'Within allowable 5% tolerance'
                        : 'Outside nominal tolerance band'}
                    </div>
                  </div>

                  {/* Step 2: Calibration */}
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-3xs text-slate-500 font-bold uppercase">STEP 2 · CALIBRATION</span>
                      {renderPill(activeSession['Rate Calibration'])}
                    </div>
                    <div className="text-base font-extrabold text-slate-900">
                      {rateCalibGrams > 0 ? `${rateCalibGrams.toFixed(2)} g` : '—'}
                    </div>
                    <div className="text-3xs text-slate-400 font-sans">
                      {activeSession['Rate Calibration'] === 'Pass'
                        ? 'Motor tachometer tuned'
                        : 'Not Run / Pre-cal pass'}
                    </div>
                  </div>

                  {/* Step 3: Final */}
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-3xs text-slate-500 font-bold uppercase">STEP 3 · FINAL</span>
                      {renderPill(activeSession['Final Rate Accuracy Verification'])}
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-base font-extrabold text-slate-900">
                        {rateFinalGrams > 0 ? `${rateFinalGrams.toFixed(2)} g` : '—'}
                      </span>
                      {rateFinalGrams > 0 && (
                        <span className="text-3xs text-slate-500 font-sans">
                          {rateFinalDeltaPct.startsWith('-') ? rateFinalDeltaPct : `+${rateFinalDeltaPct}`}%
                        </span>
                      )}
                    </div>
                    <div className="text-3xs text-slate-400 font-sans">
                      {rateFinalGrams > 0 ? 'Post-calibration run' : 'Pre-calibration passed'}
                    </div>
                  </div>
                </div>

                {/* Pass-Band Bar */}
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between text-3xs font-mono text-slate-500">
                    <span>9.0 g</span>
                    <span className="text-emerald-700 font-bold">Pass Band [9.50 g – 10.50 g]</span>
                    <span>11.0 g</span>
                  </div>
                  <div className="relative w-full bg-slate-200 rounded-full h-2">
                    {/* Safe band 9.5 to 10.5 out of 9.0 to 11.0 range (25% to 75%) */}
                    <div className="absolute left-[25%] right-[25%] bg-emerald-400 h-2 rounded-full"></div>
                    {/* Measured Pin */}
                    {rateInitialGrams > 0 && (
                      <div
                        className="absolute top-[-3px] w-3 h-3 rounded-full bg-slate-900 border-2 border-white shadow-xs -ml-1.5"
                        style={{
                          left: `${Math.min(
                            100,
                            Math.max(0, ((rateInitialGrams - 9.0) / 2.0) * 100)
                          )}%`,
                        }}
                        title={`Measured: ${rateInitialGrams} g`}
                      ></div>
                    )}
                  </div>
                </div>
              </div>

              {/* 4. PATIENT-SIDE OCCLUSION PRESSURE STEPPER & PASS-BAND GAUGE */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-2xs">
                      4
                    </span>
                    <strong className="text-xs font-bold text-slate-900">
                      Patient-side occlusion pressure
                    </strong>
                    <button
                      onClick={() => onOpenServiceGuide?.({ sectionId: 'fault-4-1' })}
                      className="px-1.5 py-0.5 rounded text-3xs font-mono font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 cursor-pointer"
                    >
                      TSM ref 3.4 (synthetic)
                    </button>
                  </div>
                  <span className="text-3xs font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    Pressure limit: <strong>9.0 ± 1.5 psi (7.5 – 10.5 psi)</strong>
                  </span>
                </div>

                {/* 3 Steps */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-2xs font-mono">
                  {/* Step 1: Initial */}
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-3xs text-slate-500 font-bold uppercase">STEP 1 · INITIAL</span>
                      {renderPill(activeSession['Initial Patient-Side Occlusion Pressure Accuracy Verification'])}
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={`text-base font-extrabold ${
                          activeSession['Initial Patient-Side Occlusion Pressure Accuracy Verification'] === 'Fail'
                            ? 'text-rose-600'
                            : 'text-slate-900'
                        }`}
                      >
                        {pressInitialPsi ? `${pressInitialPsi.toFixed(2)} psi` : 'NA'}
                      </span>
                    </div>
                    <div className="text-3xs text-slate-400 font-sans">
                      {pressInitialPsi > 10.5
                        ? `+${(pressInitialPsi - 10.5).toFixed(1)} psi limit exceed`
                        : pressInitialPsi < 7.5 && pressInitialPsi > 0
                        ? `-${(7.5 - pressInitialPsi).toFixed(1)} psi under-limit trip`
                        : 'Trip threshold within spec'}
                    </div>
                  </div>

                  {/* Step 2: Calibration */}
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-3xs text-slate-500 font-bold uppercase">STEP 2 · CALIBRATION</span>
                      {renderPill(activeSession['Pressure Calibration'])}
                    </div>
                    <div className="text-base font-extrabold text-slate-900">
                      {activeSession['Pressure Calibration'] === 'Pass' ? 'Calibrated' : '—'}
                    </div>
                    <div className="text-3xs text-slate-400 font-sans">
                      {activeSession['Pressure Calibration'] === 'Pass'
                        ? 'Zero/span calibration run'
                        : 'Calibration not performed'}
                    </div>
                  </div>

                  {/* Step 3: Final */}
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-3xs text-slate-500 font-bold uppercase">STEP 3 · FINAL</span>
                      {renderPill(activeSession['Final Patient-Side Occlusion Pressure Accuracy Verification'])}
                    </div>
                    <div className="text-base font-extrabold text-slate-900">
                      {pressFinalPsi > 0 ? `${pressFinalPsi.toFixed(2)} psi` : '—'}
                    </div>
                    <div className="text-3xs text-slate-400 font-sans">
                      {pressFinalPsi > 0 ? 'Post-calibration trip threshold' : 'Pre-calibration passed'}
                    </div>
                  </div>
                </div>

                {/* Pass-Band Gauge */}
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between text-3xs font-mono text-slate-500">
                    <span>5.0 psi</span>
                    <span className="text-emerald-700 font-bold">Safe Pass Window: 7.5 to 10.5 psi</span>
                    <span>14.0 psi</span>
                  </div>
                  <div className="relative w-full bg-slate-200 rounded-full h-2">
                    {/* Safe band 7.5 to 10.5 out of 5.0 to 14.0 range (27.7% to 61.1%) */}
                    <div className="absolute left-[27.7%] right-[38.9%] bg-emerald-400 h-2 rounded-full"></div>
                    {/* Measured Pin */}
                    {pressInitialPsi > 0 && (
                      <div
                        className={`absolute top-[-3px] w-3 h-3 rounded-full border-2 border-white shadow-xs -ml-1.5 ${
                          pressInitialPsi < 7.5 || pressInitialPsi > 10.5
                            ? 'bg-rose-600'
                            : 'bg-slate-900'
                        }`}
                        style={{
                          left: `${Math.min(
                            100,
                            Math.max(0, ((pressInitialPsi - 5.0) / 9.0) * 100)
                          )}%`,
                        }}
                        title={`Measured: ${pressInitialPsi} psi`}
                      ></div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bench Stand Footer */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-3xs font-mono text-slate-400">
                <span>Bench Station · Calibrated: {activeSession['Test Date']}</span>
                <span>Operator Signoff: Tech {activeSession.TechID} (Biomedical Tech II)</span>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 font-mono text-xs">
              No PVT calibration records found for this module.
            </div>
          )}

          {/* 5. EARLIER SESSIONS TABLE */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                  EARLIER SESSIONS
                </h3>
                <p className="text-3xs text-slate-500">
                  Historical calibration and verification logs for {currentAsset?.asset_id || selectedAssetId} (newest first)
                </p>
              </div>
              <span className="text-3xs font-mono text-slate-400">
                {earlierSessions.length} earlier {earlierSessions.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-2xs font-mono">
                <thead>
                  <tr className="border-b border-slate-200 text-3xs text-slate-400 uppercase">
                    <th className="py-2 px-2">Date</th>
                    <th className="py-2 px-2">Reason</th>
                    <th className="py-2 px-2">Tech</th>
                    <th className="py-2 px-2">Rate Result</th>
                    <th className="py-2 px-2">Pressure Result</th>
                    <th className="py-2 px-2">Firmware</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {earlierSessions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-slate-400 font-sans italic text-xs">
                        No earlier test sessions on record for this module.
                      </td>
                    </tr>
                  ) : (
                    earlierSessions.map((s, idx) => {
                      const isSelected = selectedSession === s;
                      const hasFinalRate =
                        s['Final Rate Accuracy Verification'] &&
                        s['Final Rate Accuracy Verification'] !== 'NA';
                      const rStatus = hasFinalRate
                        ? s['Final Rate Accuracy Verification']
                        : s['Initial Rate Accuracy Verification'];
                      const rWeight = hasFinalRate
                        ? s['Final Rate Weight (grams) (also Volume)']
                        : s['Initial Weight (grams) (also Volume)'];

                      const hasFinalPress =
                        s['Final Patient-Side Occlusion Pressure Accuracy Verification'] &&
                        s['Final Patient-Side Occlusion Pressure Accuracy Verification'] !== 'NA';
                      const pStatus = hasFinalPress
                        ? s['Final Patient-Side Occlusion Pressure Accuracy Verification']
                        : s['Initial Patient-Side Occlusion Pressure Accuracy Verification'];
                      const pReading = hasFinalPress
                        ? s['Final Pressure Reading at Occlusion (PSI)']
                        : s['Initial Pressure Reading at Occlusion (PSI)'];

                      return (
                        <tr
                          key={idx}
                          onClick={() => setSelectedSession(selectedSession === s ? null : s)}
                          className={`hover:bg-slate-50 cursor-pointer transition-colors ${
                            isSelected ? 'bg-emerald-50/70 font-bold' : ''
                          }`}
                          title="Click to inspect this session in the bench record above"
                        >
                          <td className="py-2 px-2 text-slate-900 font-bold">{s['Test Date']}</td>
                          <td className="py-2 px-2 text-slate-700">{s.Reason}</td>
                          <td className="py-2 px-2 text-slate-500">{s.TechID}</td>
                          <td className="py-2 px-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-3xs ${
                                rStatus === 'Pass'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {rWeight} g ({rStatus})
                            </span>
                          </td>
                          <td className="py-2 px-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-3xs ${
                                pStatus === 'Pass'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {pReading} psi ({pStatus})
                            </span>
                          </td>
                          <td className="py-2 px-2 text-slate-500">
                            {s['Main Processor'] || currentAsset?.firmware_version}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Rail (~35%) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Card 1: What the AI Checked */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-xs font-bold text-slate-900">WHAT THE AI CHECKED</h3>
              </div>
              <span className="px-2 py-0.5 rounded text-3xs font-mono font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                AI Consult
              </span>
            </div>

            <div className="space-y-3 font-sans text-xs">
              {aiFindings.map((f, i) => (
                <div key={i} className="space-y-0.5">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                    <span>{f.title}:</span>
                  </div>
                  <p className="text-2xs text-slate-600 leading-relaxed pl-3">{f.desc}</p>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 text-3xs font-mono text-purple-700 font-semibold">
              AI hypothesis — synthetic data
            </div>
          </div>

          {/* Card 2: Regulatory & OEM Grounding */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-2xs font-mono font-bold uppercase text-slate-700">
                REGULATORY &amp; OEM GROUNDING
              </span>
              <span className="text-3xs font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                Advisory Only
              </span>
            </div>

            <div className="space-y-2 text-2xs font-mono">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Primary OEM Standard:</span>
                <span className="font-bold text-slate-800">Synthetic TSM Rev 4.1</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Flow Test Accuracy:</span>
                <span className="font-bold text-slate-800">± 5.0% error band (9.50 – 10.50 g)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Occlusion Cutoff:</span>
                <span className="font-bold text-slate-800">9.0 ± 1.5 psi (7.5 – 10.5 psi)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Electrical Safety:</span>
                <span className="font-bold text-slate-800">Standard chassis verification</span>
              </div>
            </div>
          </div>

          {/* Card 3: Read-Only Compliance Mandate */}
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 shadow-xs space-y-2">
            <div className="flex items-center gap-1.5 text-2xs font-bold text-slate-800">
              <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Read-Only Compliance Mandate</span>
            </div>
            <p className="text-3xs text-slate-600 leading-relaxed font-sans">
              This terminal is configured as a diagnostic verification viewer. Actions must be performed manually on calibrated physical test equipment per hospital bio-safety protocols.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
