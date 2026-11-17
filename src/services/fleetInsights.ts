import { assets, mapComponentToSubsystem, repairs, repairsByAsset } from './diagnosticEngine.ts';
import pvtRecordsData from '../data/pvtRecords.json';
import { PvtRecord, WorkOrder } from '../types/index.ts';

const pvtRecords = pvtRecordsData as unknown as PvtRecord[];

export interface AttentionItem {
  assetId: string;
  facility: string;
  firmware: string;
  escalation: boolean; // Rule §3.1: 3+ Pressure / Occlusion repairs in 12 months
  calibrationTrap: boolean; // a repair that did not hold (first_time_fix = N)
  repairs12m: number;
  latestWO: WorkOrder;
}

export interface FleetSummary {
  total: number;
  facilities: Array<{ name: string; count: number }>;
  attention: AttentionItem[];
  escalations: number;
  calibrationTraps: number;
  pmDue: number;
}

function compute(): FleetSummary {
  const escalation = new Map<string, number>();
  for (const [assetId, wos] of Object.entries(repairsByAsset)) {
    if (!wos?.length) continue;
    const latest = new Date(wos[wos.length - 1].date_reported + 'T00:00:00');
    const cutoff = new Date(latest);
    cutoff.setFullYear(cutoff.getFullYear() - 1);
    const n = wos.filter((w) => {
      const d = new Date(w.date_reported + 'T00:00:00');
      return d >= cutoff && d <= latest && mapComponentToSubsystem(w.failed_component) === 'Pressure / Occlusion';
    }).length;
    if (n >= 3) escalation.set(assetId, n);
  }

  const traps = new Set(repairs.filter((r) => r.first_time_fix === 'N').map((r) => r.asset_id));

  const attention: AttentionItem[] = [...new Set([...escalation.keys(), ...traps])]
    .map((assetId) => {
      const asset = assets.find((a) => a.asset_id === assetId);
      const wos = repairsByAsset[assetId] || [];
      return {
        assetId,
        facility: asset?.facility || '',
        firmware: asset?.firmware_version || '',
        escalation: escalation.has(assetId),
        calibrationTrap: traps.has(assetId),
        repairs12m: escalation.get(assetId) || 0,
        latestWO: wos[wos.length - 1],
      };
    })
    .filter((i) => i.latestWO)
    .sort(
      (a, b) =>
        Number(b.escalation) - Number(a.escalation) ||
        b.repairs12m - a.repairs12m ||
        b.latestWO.date_reported.localeCompare(a.latestWO.date_reported)
    );

  // Annual PM due: no Preventive Maintenance PVT session in the last 11 months.
  const serialToAsset: Record<string, string> = {};
  assets.forEach((a) => (serialToAsset[a.serial_number] = a.asset_id));
  const lastPm: Record<string, Date> = {};
  pvtRecords.forEach((p) => {
    if (p.Reason !== 'Preventive Maintenance') return;
    const id = serialToAsset[p['Serial No.']];
    const d = new Date(p['Test Date']);
    if (id && !isNaN(d.getTime()) && (!lastPm[id] || d > lastPm[id])) lastPm[id] = d;
  });
  const ref = new Date('2026-11-01T00:00:00');
  const pmDue = assets.filter((a) => {
    const d = lastPm[a.asset_id];
    return !d || (ref.getTime() - d.getTime()) / (1000 * 60 * 60 * 24 * 30.4) >= 11;
  }).length;

  const facilityCounts: Record<string, number> = {};
  assets.forEach((a) => (facilityCounts[a.facility] = (facilityCounts[a.facility] || 0) + 1));

  return {
    total: assets.length,
    facilities: Object.entries(facilityCounts).map(([name, count]) => ({ name, count })),
    attention,
    escalations: escalation.size,
    calibrationTraps: traps.size,
    pmDue,
  };
}

let cached: FleetSummary | null = null;
export function getFleetSummary(): FleetSummary {
  if (!cached) cached = compute();
  return cached;
}
