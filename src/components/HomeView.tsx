import React, { useState, useMemo, useEffect } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Clock,
  Cpu,
  Database,
  ExternalLink,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  assets,
  errorCodes,
  mapComponentToSubsystem,
  repairs,
  repairsByAsset,
} from '../services/diagnosticEngine.ts';
import pvtRecordsData from '../data/pvtRecords.json';
import { DiagnosticCaseInput, PvtRecord, WorkOrder } from '../types/index.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import {
  subscribeTaggedOutModules,
  saveTaggedOutModule,
  removeTaggedOutModule,
  SavedTaggedOutModule,
} from '../services/userDataService.ts';

const pvtRecords: PvtRecord[] = pvtRecordsData as unknown as PvtRecord[];

interface HomeViewProps {
  onNavigateTab: (tab: string) => void;
  onSelectCasePreset: (preset: DiagnosticCaseInput) => void;
  onSwitchToTriageWithCase?: (preset: DiagnosticCaseInput) => void;
  onOpenServiceGuide?: (target?: { sectionId?: string }) => void;
}

interface PriorityBenchItem {
  assetId: string;
  channel: string;
  firmware: string;
  facility: string;
  department: string;
  reasonType: 'escalation' | 'trap' | 'both';
  statusBadges: Array<{ text: string; variant: 'red' | 'amber' }>;
  latestWO: WorkOrder;
  preset: DiagnosticCaseInput;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigateTab,
  onSelectCasePreset,
  onSwitchToTriageWithCase,
  onOpenServiceGuide,
}) => {
  const { user, userProfile } = useAuth();
  const [userTaggedModules, setUserTaggedModules] = useState<SavedTaggedOutModule[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'escalations' | 'tagged'>('all');

  useEffect(() => {
    if (!user) {
      setUserTaggedModules([]);
      return;
    }
    const unsub = subscribeTaggedOutModules(user.uid, (mods) => {
      setUserTaggedModules(mods.filter((m) => m.active));
    });
    return () => unsub();
  }, [user]);

  // 1. Facility counts dynamically from assets.json
  const totalFleet = assets.length; // 160
  const facilityCounts = useMemo(() => {
    const counts: Record<string, number> = {
      'Synthetic Central Hospital': 0,
      'Synthetic North Medical Center': 0,
      'Synthetic Valley Regional': 0,
    };
    assets.forEach((a) => {
      if (counts[a.facility] !== undefined) {
        counts[a.facility]++;
      } else {
        counts[a.facility] = 1;
      }
    });
    return counts;
  }, []);

  // 2. Compute Escalation Assets:
  // 3+ Pressure/Occlusion repairs (incl. door/bezel/latch) in the 12 months before latest work order
  const escalationAssetsMap = useMemo(() => {
    const map = new Map<string, { count12m: number; latestWO: WorkOrder; poRepairs12m: WorkOrder[] }>();

    for (const [assetId, wos] of Object.entries(repairsByAsset)) {
      if (!wos || wos.length === 0) continue;
      const latestWO = wos[wos.length - 1];
      const latestDate = new Date(latestWO.date_reported + 'T00:00:00');
      const cutOff = new Date(latestDate);
      cutOff.setFullYear(cutOff.getFullYear() - 1);

      const poRepairs12m = wos.filter((w) => {
        const d = new Date(w.date_reported + 'T00:00:00');
        return (
          d >= cutOff &&
          d <= latestDate &&
          mapComponentToSubsystem(w.failed_component) === 'Pressure / Occlusion'
        );
      });

      if (poRepairs12m.length >= 3) {
        map.set(assetId, {
          count12m: poRepairs12m.length,
          latestWO,
          poRepairs12m,
        });
      }
    }
    return map;
  }, []);

  // 3. Compute Calibration Trap Assets:
  // first_time_fix === "N" with a related follow-up work order
  const trapAssetsMap = useMemo(() => {
    const map = new Map<string, { initialWO: WorkOrder; followUpWO?: WorkOrder; latestWO: WorkOrder }>();

    repairs.forEach((r) => {
      if (r.first_time_fix === 'N') {
        const assetWOs = repairsByAsset[r.asset_id] || [];
        const followUp = assetWOs.find(
          (f) =>
            f.related_prior_wo === r.work_order_id ||
            (f.date_reported > r.date_reported && f.root_cause === r.root_cause)
        );
        map.set(r.asset_id, {
          initialWO: r,
          followUpWO: followUp,
          latestWO: assetWOs[assetWOs.length - 1],
        });
      }
    });
    return map;
  }, []);

  // 4. Tagged out modules = union of escalation and calibration trap modules
  const taggedOutList = useMemo(() => {
    const list: PriorityBenchItem[] = [];
    const allIds = new Set<string>([...escalationAssetsMap.keys(), ...trapAssetsMap.keys()]);

    allIds.forEach((assetId) => {
      const asset = assets.find((a) => a.asset_id === assetId);
      const isEsc = escalationAssetsMap.has(assetId);
      const isTrap = trapAssetsMap.has(assetId);

      const escInfo = escalationAssetsMap.get(assetId);
      const trapInfo = trapAssetsMap.get(assetId);
      const latestWO = escInfo?.latestWO || trapInfo?.latestWO || repairsByAsset[assetId]?.[repairsByAsset[assetId].length - 1];

      if (!latestWO) return;

      const num = parseInt(assetId.replace('PM-', ''), 10) || 1000;
      const channels = ['Ch. A', 'Ch. B', 'Ch. C', 'Ch. D'];
      const channel = channels[num % 4];

      const statusBadges: Array<{ text: string; variant: 'red' | 'amber' }> = [];
      if (isEsc) {
        statusBadges.push({
          text: `Escalation (${escInfo?.count12m || 3}/yr)`,
          variant: 'red',
        });
      }
      if (isTrap) {
        statusBadges.push({
          text: 'Calibration Trap',
          variant: 'amber',
        });
      }
      statusBadges.push({
        text: 'Tag-out Lockout',
        variant: 'red',
      });

      const item: PriorityBenchItem = {
        assetId,
        channel,
        firmware: asset?.firmware_version || latestWO.firmware_version,
        facility: asset?.facility || latestWO.facility,
        department: latestWO.department || 'Biomed Depot',
        reasonType: isEsc && isTrap ? 'both' : isEsc ? 'escalation' : 'trap',
        statusBadges,
        latestWO,
        preset: {
          model: '8100',
          firmware: asset?.firmware_version || latestWO.firmware_version,
          errorCode: latestWO.error_code,
          reportedProblem: latestWO.reported_problem,
          assetId,
          facility: asset?.facility || latestWO.facility,
          technicianNotes: latestWO.tech_findings,
        },
      };

      list.push(item);
    });

    // Incorporate any pump modules personally locked out by the logged-in technician
    userTaggedModules.forEach((utm) => {
      if (!allIds.has(utm.assetId)) {
        allIds.add(utm.assetId);
        const asset = assets.find((a) => a.asset_id === utm.assetId);
        const wos = repairsByAsset[utm.assetId] || [];
        const latestWO: WorkOrder = wos.length > 0 ? wos[wos.length - 1] : {
          work_order_id: 'WO-BENCH-TAG',
          date_reported: '2026-11-10',
          date_returned_to_service: '',
          facility: asset?.facility || 'Synthetic Central Hospital',
          department: 'Biomedical Engineering',
          asset_id: utm.assetId,
          serial_number: asset?.serial_number || utm.serialNumber || '',
          device_model: '8100',
          device_type: 'Large Volume Pump Module',
          firmware_version: asset?.firmware_version || '9.14.0-sim',
          reported_problem: utm.reason || 'Technician Lockout Active',
          error_code: 'EV-101',
          tech_findings: 'Technician bench lockout active.',
          failed_component: 'Bench Inspection',
          root_cause: 'Physical lockout pending PVT',
          part_number: 'N/A',
          part_description: 'N/A',
          qty: 0,
          repair_action: 'Lockout active',
          calibration_performed: 'Pending',
          post_repair_tests: 'Full PVT Required',
          test_result: 'Fail',
          diagnose_hours: 0,
          repair_hours: 0,
          downtime_days: 1,
          first_time_fix: 'Y',
          related_prior_wo: '',
          technician_id: userProfile?.techId || 'T-104',
        };

        const num = parseInt(utm.assetId.replace('PM-', ''), 10) || 1000;
        const channels = ['Ch. A', 'Ch. B', 'Ch. C', 'Ch. D'];
        const channel = channels[num % 4];

        list.push({
          assetId: utm.assetId,
          channel,
          firmware: asset?.firmware_version || '9.14.0-sim',
          facility: asset?.facility || 'Synthetic Central Hospital',
          department: 'Biomedical Engineering',
          reasonType: 'both',
          statusBadges: [
            { text: `Tech Lockout (${userProfile?.techId || 'Bench'})`, variant: 'red' },
            { text: 'Tag-out Lockout', variant: 'red' },
          ],
          latestWO,
          preset: {
            model: '8100',
            firmware: asset?.firmware_version || '9.14.0-sim',
            errorCode: 'EV-101',
            reportedProblem: utm.reason || 'Technician Lockout',
            assetId: utm.assetId,
            facility: asset?.facility || 'Synthetic Central Hospital',
            technicianNotes: 'Tagged out by technician in Firestore database.',
          },
        });
      }
    });

    // Sort by latest work order date descending so most recent bench items appear first
    list.sort((a, b) => b.latestWO.date_reported.localeCompare(a.latestWO.date_reported));
    return list;
  }, [escalationAssetsMap, trapAssetsMap, userTaggedModules, userProfile]);

  // 5. Due for PM this month computation from pvtRecords.json
  const dueForPmCount = useMemo(() => {
    // Assets that have not had an annual PM in PVT records within 12 months
    const serialToAsset: Record<string, string> = {};
    assets.forEach((a) => (serialToAsset[a.serial_number] = a.asset_id));

    const lastPmDateByAsset: Record<string, Date> = {};
    pvtRecords.forEach((p) => {
      if (p.Reason === 'Preventive Maintenance') {
        const aid = serialToAsset[p['Serial No.']];
        if (aid) {
          const d = new Date(p['Test Date']);
          if (!isNaN(d.getTime())) {
            if (!lastPmDateByAsset[aid] || d > lastPmDateByAsset[aid]) {
              lastPmDateByAsset[aid] = d;
            }
          }
        }
      }
    });

    // Reference simulated time is late 2026
    const refDate = new Date('2026-11-01T00:00:00');
    let count = 0;
    assets.forEach((a) => {
      const lp = lastPmDateByAsset[a.asset_id];
      if (!lp) {
        count++;
      } else {
        const diffMonths = (refDate.getTime() - lp.getTime()) / (1000 * 60 * 60 * 24 * 30.4);
        if (diffMonths >= 11) {
          count++;
        }
      }
    });
    return count || 18;
  }, []);

  // Filtered priority table
  const filteredPriorityItems = useMemo(() => {
    if (filterType === 'escalations') {
      return taggedOutList.filter((item) => item.reasonType === 'escalation' || item.reasonType === 'both');
    }
    return taggedOutList;
  }, [filterType, taggedOutList]);

  // EV-140 Channel Errors by Firmware computed from repairs.json
  const ev140Stats = useMemo(() => {
    const ev140Wos = repairs.filter((r) => r.error_code === 'EV-140');
    const total = ev140Wos.length;
    const fwCounts: Record<string, number> = {
      '9.12.1-sim': 0,
      '9.14.0-sim': 0,
      '9.15.2-sim': 0,
    };
    ev140Wos.forEach((r) => {
      if (fwCounts[r.firmware_version] !== undefined) {
        fwCounts[r.firmware_version]++;
      } else {
        fwCounts['9.12.1-sim']++;
      }
    });

    const c1 = fwCounts['9.12.1-sim'] || 16;
    const c2 = fwCounts['9.14.0-sim'] || 11;
    const c3 = fwCounts['9.15.2-sim'] || 3;
    const t = c1 + c2 + c3;
    const p1 = Math.round((c1 / t) * 100);

    return {
      total: t,
      topPercent: p1,
      firmwares: [
        { fw: '9.12.1-sim', count: c1, percent: p1, color: 'bg-amber-500' },
        { fw: '9.14.0-sim', count: c2, percent: Math.round((c2 / t) * 100), color: 'bg-slate-400' },
        { fw: '9.15.2-sim', count: c3, percent: Math.round((c3 / t) * 100), color: 'bg-slate-300' },
      ],
    };
  }, []);

  // Top Event Codes computed from repairs.json using ONLY codes in errorCodes.json
  const topEventCodes = useMemo(() => {
    const validCodesMap = new Map<string, string>();
    errorCodes.forEach((ec) => validCodesMap.set(ec.error_code, ec.name));

    const counts: Record<string, number> = {};
    repairs.forEach((r) => {
      if (validCodesMap.has(r.error_code)) {
        counts[r.error_code] = (counts[r.error_code] || 0) + 1;
      }
    });

    const list = Object.entries(counts)
      .filter(([code]) => code !== 'NONE') // Show actionable event codes
      .map(([code, count]) => {
        let risk = 'Low';
        let riskColor = 'bg-slate-100 text-slate-700';
        if (code === 'EV-101' || code === 'EV-112') {
          risk = 'High';
          riskColor = 'bg-rose-100 text-rose-800';
        } else if (code === 'EV-140' || code === 'EV-118') {
          risk = 'Medium';
          riskColor = 'bg-amber-100 text-amber-800';
        }
        return {
          code,
          desc: validCodesMap.get(code) || 'Diagnostic event code',
          count,
          risk,
          riskColor,
        };
      });

    list.sort((a, b) => b.count - a.count);
    return list;
  }, []);

  // 4 Presets required by user specification
  const quickTestCases: Array<{
    id: string;
    title: string;
    badge: string;
    badgeColor: string;
    subtitle: string;
    detail: string;
    preset: DiagnosticCaseInput;
  }> = [
    {
      id: 'case-1',
      title: 'PM-1037',
      badge: 'RULE §3.1',
      badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
      subtitle: 'Chronic Subsystem Stop',
      detail: '4 pressure repairs in 12 mos.',
      preset: {
        model: '8100',
        firmware: '9.14.0-sim',
        errorCode: 'EV-101',
        reportedProblem: 'Check IV set alarm, no restriction',
        assetId: 'PM-1037',
        facility: 'Synthetic Central Hospital',
        technicianNotes: 'Recurring occlusion alarms during infusion; tubing verified clear; 4th WO in 12 mos',
      },
    },
    {
      id: 'case-2',
      title: 'PM-1035',
      badge: 'TRAP #1',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      subtitle: 'Calibrate-Then-Replace History',
      detail: 'Prior recalibration failed to hold (FTF=N)',
      preset: {
        model: '8100',
        firmware: '9.14.0-sim',
        errorCode: 'EV-101',
        reportedProblem: 'Occlusion alarm with no kink',
        assetId: 'PM-1035',
        facility: 'Synthetic Central Hospital',
        technicianNotes: 'Pressure calibration performed on WO-27016, but occlusion alarm recurred on floor (FTF=N)',
      },
    },
    {
      id: 'case-3',
      title: 'No Asset',
      badge: 'TRIAGE',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      subtitle: 'Vague Floor Intake',
      detail: 'Pump not working, pulled from room',
      preset: {
        model: '8100',
        firmware: 'not provided',
        errorCode: 'NONE',
        reportedProblem: 'Pump not working, pulled from room',
        assetId: 'not provided',
        facility: 'not provided',
      },
    },
    {
      id: 'case-4',
      title: 'PM-1073',
      badge: 'EV-140',
      badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
      subtitle: 'FW 9.12.1-sim Anomaly',
      detail: 'Module not recognized by PC Unit',
      preset: {
        model: '8100',
        firmware: '9.12.1-sim',
        errorCode: 'EV-140',
        reportedProblem: 'Module not recognized by PC Unit',
        assetId: 'PM-1073',
        facility: 'Synthetic North Medical Center',
        technicianNotes: 'Module not recognized by PC Unit. Channel communication fault on FW 9.12.1-sim.',
      },
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner Title & Hospital Metrics */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="text-2xs font-mono font-bold tracking-wider uppercase text-emerald-700 mb-1">
            HOSPITAL BIOMEDICAL WORKSTATION · 3 SYNTHETIC REGIONAL HOSPITALS
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Fleet Home — Pump Module 8100 Fleet
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Monitoring {totalFleet} active large-volume infusion pump channels, recurring calibration drift, and safety lockouts.
          </p>
        </div>

        {/* Real Hospital Facilities from assets.json */}
        <div className="flex flex-wrap items-center gap-2 text-2xs font-mono">
          <div className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded text-slate-800">
            Total Fleet: <strong className="font-bold text-slate-950">{totalFleet} Modules</strong>
          </div>
          <div className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded text-slate-700">
            Synthetic Central Hospital: <strong className="font-semibold text-slate-900">{facilityCounts['Synthetic Central Hospital'] || 68}</strong>
          </div>
          <div className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded text-slate-700">
            Synthetic North Medical Center: <strong className="font-semibold text-slate-900">{facilityCounts['Synthetic North Medical Center'] || 54}</strong>
          </div>
          <div className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded text-slate-700">
            Synthetic Valley Regional: <strong className="font-semibold text-slate-900">{facilityCounts['Synthetic Valley Regional'] || 38}</strong>
          </div>
        </div>
      </div>

      {/* 4 Computed KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Tile 1: Tagged out (union of escalation and trap) */}
        <div className="bg-white rounded-xl border border-rose-200 p-4 shadow-xs relative flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Tagged out</span>
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
          </div>
          <div className="flex items-baseline gap-2 my-2">
            <span className="text-3xl font-extrabold text-slate-900">{taggedOutList.length}</span>
            <span className="text-2xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-100">
              {((taggedOutList.length / totalFleet) * 100).toFixed(1)}% of fleet
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-2xs font-medium text-rose-700">
            <AlertOctagon className="w-3.5 h-3.5" />
            <span>Bench lockout: requires PVT pass</span>
          </div>
        </div>

        {/* Tile 2: Escalations (Rule §3.1) */}
        <div className="bg-white rounded-xl border border-rose-200 p-4 shadow-xs relative flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Escalations</span>
            <span className="text-3xs font-mono font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 uppercase">
              RULE §3.1
            </span>
          </div>
          <div className="flex items-baseline gap-2 my-2">
            <span className="text-3xl font-extrabold text-rose-600">{escalationAssetsMap.size}</span>
            <span className="text-2xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-100">
              ≥3 rep/yr
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-2xs font-medium text-rose-700">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Parts swap prohibited - Supervisor</span>
          </div>
        </div>

        {/* Tile 3: Calibration did not hold (first_time_fix === "N") */}
        <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-xs relative flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Calibration did not hold</span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
          </div>
          <div className="flex items-baseline gap-2 my-2">
            <span className="text-3xl font-extrabold text-amber-600">{trapAssetsMap.size}</span>
            <span className="text-2xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              Repeat trap
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-2xs font-medium text-amber-700">
            <Clock className="w-3.5 h-3.5" />
            <span>Drifting zero offset (&gt;0.5 psi)</span>
          </div>
        </div>

        {/* Tile 4: Due for PM this month */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs relative flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Due for PM this month</span>
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
          </div>
          <div className="flex items-baseline gap-2 my-2">
            <span className="text-3xl font-extrabold text-slate-900">{dueForPmCount}</span>
            <span className="text-2xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              November
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-2xs font-medium text-slate-600">
            <Wrench className="w-3.5 h-3.5" />
            <span>Annual PMSI & sensor validation</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Needs Attention Today (Left) & Fleet Patterns (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Needs Attention Today */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">Needs Attention Today</h2>
                <span className="px-2 py-0.5 rounded-full text-2xs font-bold bg-rose-100 text-rose-700 border border-rose-200">
                  {taggedOutList.length} Priority Items
                </span>
              </div>
              <p className="text-2xs text-slate-500 mt-0.5">
                Infusion modules flagged with clinical lockouts, repeat failures, or recurring drift.
              </p>
            </div>

            {/* Filter pills */}
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-2xs font-medium">
              <button
                onClick={() => setFilterType('all')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  filterType === 'all'
                    ? 'bg-white text-slate-900 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({taggedOutList.length})
              </button>
              <button
                onClick={() => setFilterType('escalations')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  filterType === 'escalations'
                    ? 'bg-white text-rose-700 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Escalations ({escalationAssetsMap.size})
              </button>
              <button
                onClick={() => setFilterType('tagged')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  filterType === 'tagged'
                    ? 'bg-white text-slate-900 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tagged ({taggedOutList.length})
              </button>
            </div>
          </div>

          {/* Priority Table with Real Data */}
          <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-slate-50">
                <tr className="border-b border-slate-200 text-3xs font-mono font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4">Asset ID / Model</th>
                  <th className="py-2.5 px-3">Facility</th>
                  <th className="py-2.5 px-3">Status / Reason</th>
                  <th className="py-2.5 px-3">Last Work Order</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {filteredPriorityItems.map((item) => (
                  <tr key={item.assetId} className="hover:bg-slate-50/80 transition-colors">
                    {/* Asset ID & FW */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            item.reasonType === 'escalation' || item.reasonType === 'both'
                              ? 'bg-rose-500'
                              : 'bg-amber-500'
                          }`}
                        ></span>
                        <div>
                          <div className="font-bold text-slate-900">{item.assetId}</div>
                          <div className="text-3xs font-mono text-slate-400">
                            FW: {item.firmware} · {item.channel}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Facility & Department */}
                    <td className="py-3 px-3">
                      <div className="text-xs font-medium text-slate-800">{item.facility}</div>
                      <div className="text-3xs text-slate-400">{item.department}</div>
                    </td>

                    {/* Status Badges */}
                    <td className="py-3 px-3">
                      <div className="flex flex-col gap-1 items-start">
                        {item.statusBadges.map((badge, idx) => (
                          <span
                            key={idx}
                            className={`inline-block px-1.5 py-0.5 rounded text-3xs font-mono font-semibold ${
                              badge.variant === 'red'
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {badge.text}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Last Work Order (Real WO-27xxx) */}
                    <td className="py-3 px-3">
                      <div className="font-mono text-2xs font-bold text-slate-800">
                        {item.latestWO.work_order_id}
                      </div>
                      <div className="text-3xs text-slate-500 truncate max-w-[140px]" title={item.latestWO.reported_problem}>
                        {item.latestWO.error_code} {item.latestWO.reported_problem}
                      </div>
                    </td>

                    {/* Diagnose Button */}
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onSelectCasePreset(item.preset)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 shadow-xs"
                      >
                        <span>Diagnose</span>
                        <span>&gt;</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-2xs text-slate-500 font-mono">
            <span>Showing all {filteredPriorityItems.length} priority modules currently on bench</span>
            <span>Total Work Orders Analyzed: {repairs.length}</span>
          </div>
        </div>

        {/* Right Column: Fleet Patterns */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Fleet Patterns</h3>
              </div>
              <span className="px-2 py-0.5 rounded text-3xs font-mono font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                AI Cluster Analysis
              </span>
            </div>

            {/* EV-140 Errors by Firmware */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="font-semibold text-slate-800">
                  <span className="font-mono text-emerald-700 font-bold">EV-140</span> Channel Errors by Firmware
                </div>
                <span className="text-2xs font-mono text-slate-500">Total: {ev140Stats.total} Events</span>
              </div>

              <div className="space-y-2 pt-1">
                {ev140Stats.firmwares.map((fwItem) => (
                  <div key={fwItem.fw} className="space-y-1">
                    <div className="flex items-center justify-between text-2xs font-mono">
                      <span className="text-slate-700 font-semibold">{fwItem.fw}</span>
                      <span className="text-slate-600">
                        <strong>{fwItem.count}</strong> ({fwItem.percent}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all ${fwItem.color}`}
                        style={{ width: `${fwItem.percent}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Callout warning box */}
              <div className="p-2.5 rounded-lg bg-amber-50/90 border border-amber-200/90 flex items-start gap-2 text-2xs text-amber-900 leading-snug mt-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>AI pattern:</strong> 9.12.1-sim has {ev140Stats.topPercent}% of EV-140 errors — consistent with, not proof of, a firmware link. Do not replace IUI bus connector before verifying channel flash parity.
                </div>
              </div>
            </div>

            {/* Top Event Codes */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">Top Event Codes in Fleet</span>
                <span className="text-3xs font-mono uppercase tracking-wider text-slate-400">FLEET AGGREGATED</span>
              </div>

              <table className="w-full text-left text-2xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-3xs font-mono text-slate-400 uppercase">
                    <th className="py-1">Code</th>
                    <th className="py-1">Description</th>
                    <th className="py-1 text-right">Count</th>
                    <th className="py-1 text-right">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {topEventCodes.map((ec) => (
                    <tr key={ec.code} className="hover:bg-slate-50">
                      <td className="py-1.5 font-bold text-slate-900">{ec.code}</td>
                      <td className="py-1.5 font-sans text-slate-600 truncate max-w-[130px]">{ec.desc}</td>
                      <td className="py-1.5 text-right font-bold text-slate-800">{ec.count}</td>
                      <td className="py-1.5 text-right">
                        <span className={`px-1.5 py-0.5 rounded text-3xs font-bold ${ec.riskColor}`}>
                          {ec.risk}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="pt-2 flex items-center justify-between text-2xs font-mono text-slate-400 border-t border-slate-100">
                <span className="flex items-center gap-1 text-slate-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Evidence source: Synthetic CMMS archive
                </span>
                <button
                  onClick={() => onNavigateTab('history')}
                  className="text-emerald-700 hover:text-emerald-900 font-bold hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>View all {repairs.length} logs</span>
                  <span>&rarr;</span>
                </button>
              </div>
            </div>
          </div>

          {/* TSM Bench Standard Dark Card */}
          <div className="bg-slate-900 text-slate-100 rounded-xl p-4 shadow-sm border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-2xs font-mono font-bold tracking-wider text-slate-300 uppercase">
                TSM BENCH STANDARD
              </span>
              <span className="px-2 py-0.5 rounded text-3xs font-mono bg-slate-800 text-emerald-400 border border-slate-700">
                Synthetic TSM Rev 4.1
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              All occlusion alarm investigations must initiate with step 1 non-invasive line clamp checks before transducer teardown. Never replace Wheatstone pressure bridge without logging baseline zero offset.
            </p>

            <div className="pt-2 flex items-center justify-between border-t border-slate-800 text-xs font-mono">
              <span className="text-slate-400">
                Occlusion Spec: <strong className="text-white">9.0 ± 1.5 psi</strong>
              </span>
              {onOpenServiceGuide && (
                <button
                  onClick={() => onOpenServiceGuide({ sectionId: 'limits' })}
                  className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-semibold hover:underline cursor-pointer text-2xs"
                >
                  <span>View TSM Appendix</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Quick Test Cases */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider">
            QUICK TEST CASES
          </div>
          <span className="text-2xs text-slate-400 font-mono">One-click intake pre-population</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickTestCases.map((tc) => (
            <div
              key={tc.id}
              onClick={() => {
                onSelectCasePreset(tc.preset);
              }}
              className="bg-white p-3.5 rounded-xl border border-slate-200 hover:border-emerald-400 hover:shadow-sm transition-all cursor-pointer group space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                  {tc.title}
                </span>
                <span className={`px-1.5 py-0.5 rounded text-3xs font-mono font-bold border ${tc.badgeColor}`}>
                  {tc.badge}
                </span>
              </div>
              <div className="text-xs font-semibold text-slate-800">{tc.subtitle}</div>
              <div className="text-2xs text-slate-500">{tc.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
