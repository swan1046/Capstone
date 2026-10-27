import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Eye,
  Filter,
  History,
  Layers,
  Search,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { assets, isWithin12Months, mapComponentToSubsystem, repairs } from '../services/diagnosticEngine.ts';
import { Asset, DeviceModel, DiagnosticCaseInput, SubsystemType } from '../types/index.ts';

interface AssetRegistryViewProps {
  onSelectAssetForDiagnosis: (input: DiagnosticCaseInput) => void;
}

export const AssetRegistryView: React.FC<AssetRegistryViewProps> = ({
  onSelectAssetForDiagnosis,
}) => {
  const [search, setSearch] = useState<string>('');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [facilityFilter, setFacilityFilter] = useState<string>('all');
  const [escalationFilter, setEscalationFilter] = useState<boolean>(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

  // Compute repairs and subsystem breakdown per asset (12m and lifetime)
  const assetStats = useMemo(() => {
    const stats: Record<
      string,
      {
        totalRepairs: number;
        subsystemCounts: Record<SubsystemType, number>;
        subsystemCounts12m: Record<SubsystemType, number>;
        latestDate: string;
        hasEscalation: boolean;
        escalationSubsystem?: SubsystemType;
        badgeText?: string;
      }
    > = {};

    assets.forEach((a) => {
      stats[a.asset_id] = {
        totalRepairs: 0,
        subsystemCounts: {
          'Pressure / Occlusion': 0,
          'Flow / Delivery': 0,
          'Syringe Detection': 0,
          'Door / Mechanical': 0,
          Keypad: 0,
          'Housing / Structure': 0,
          Connectivity: 0,
          Power: 0,
          'Use Error / None': 0,
        },
        subsystemCounts12m: {
          'Pressure / Occlusion': 0,
          'Flow / Delivery': 0,
          'Syringe Detection': 0,
          'Door / Mechanical': 0,
          Keypad: 0,
          'Housing / Structure': 0,
          Connectivity: 0,
          Power: 0,
          'Use Error / None': 0,
        },
        latestDate: 'Never',
        hasEscalation: false,
      };
    });

    repairs.forEach((wo) => {
      if (stats[wo.asset_id]) {
        stats[wo.asset_id].totalRepairs++;
        const sub = mapComponentToSubsystem(wo.failed_component);
        stats[wo.asset_id].subsystemCounts[sub]++;
        if (isWithin12Months(wo.date_reported)) {
          stats[wo.asset_id].subsystemCounts12m[sub]++;
        }

        if (stats[wo.asset_id].latestDate === 'Never' || wo.date_reported > stats[wo.asset_id].latestDate) {
          stats[wo.asset_id].latestDate = wo.date_reported;
        }
      }
    });

    // Check escalation: >= 3 repairs on same subsystem in the last 12 months only
    Object.keys(stats).forEach((id) => {
      for (const [subName, count12m] of Object.entries(stats[id].subsystemCounts12m)) {
        if (subName !== 'Use Error / None' && count12m >= 3) {
          const sub = subName as SubsystemType;
          const countLifetime = stats[id].subsystemCounts[sub];
          stats[id].hasEscalation = true;
          stats[id].escalationSubsystem = sub;
          stats[id].badgeText = `${count12m} in last 12 months (${countLifetime} lifetime)`;
          break;
        }
      }
    });

    return stats;
  }, []);

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      if (modelFilter !== 'all' && a.device_model !== modelFilter) return false;
      if (facilityFilter !== 'all' && a.facility !== facilityFilter) return false;
      if (escalationFilter && !assetStats[a.asset_id]?.hasEscalation) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesId = a.asset_id.toLowerCase().includes(q);
        const matchesSerial = a.serial_number.toLowerCase().includes(q);
        const matchesFacility = a.facility.toLowerCase().includes(q);
        return matchesId || matchesSerial || matchesFacility;
      }
      return true;
    });
  }, [search, modelFilter, facilityFilter, escalationFilter, assetStats]);

  const selectedAssetWorkOrders = useMemo(() => {
    if (!selectedAsset) return [];
    return repairs
      .filter((r) => r.asset_id === selectedAsset.asset_id)
      .sort((a, b) => new Date(b.date_reported).getTime() - new Date(a.date_reported).getTime());
  }, [selectedAsset]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Title & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Hospital Infusion Pump Asset Registry
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Fleet tracking for 210 active devices (140 LVP-X1 large-volume & 70 SYR-X1 syringe pumps)
          </p>
        </div>

        {/* Fleet KPI mini strip */}
        <div className="flex items-center gap-3 text-xs font-mono bg-white p-2 border border-slate-200 rounded-lg shadow-xs">
          <div className="text-slate-600">
            Total Assets: <strong className="text-slate-900">{assets.length}</strong>
          </div>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <div className="text-slate-600">
            WOs: <strong className="text-slate-900">{repairs.length}</strong>
          </div>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <div className="text-red-600 font-bold flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Escalation Assets: {Object.values(assetStats).filter((s) => s.hasEscalation).length}</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {/* Search */}
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Asset ID (e.g. LV-1002, SY-2068) or Serial..."
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md pl-9 pr-3 py-2 text-slate-900 focus:outline-emerald-500"
            />
          </div>

          {/* Model Filter */}
          <div className="sm:col-span-3">
            <select
              value={modelFilter}
              onChange={(e) => setModelFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
            >
              <option value="all">All Models (LVP-X1 & SYR-X1)</option>
              <option value="LVP-X1">LVP-X1 (Large-Volume)</option>
              <option value="SYR-X1">SYR-X1 (Syringe Pump)</option>
            </select>
          </div>

          {/* Facility Filter */}
          <div className="sm:col-span-2">
            <select
              value={facilityFilter}
              onChange={(e) => setFacilityFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
            >
              <option value="all">All Facilities</option>
              <option value="Facility-North">Facility-North</option>
              <option value="Facility-Central">Facility-Central</option>
              <option value="Facility-South">Facility-South</option>
            </select>
          </div>

          {/* Escalation Only Check */}
          <div className="sm:col-span-2 flex items-center">
            <button
              onClick={() => setEscalationFilter(!escalationFilter)}
              className={`w-full py-2 px-2 text-xs font-medium rounded-md border transition-colors flex items-center justify-center gap-1.5 ${
                escalationFilter
                  ? 'bg-red-50 text-red-700 border-red-300 font-semibold'
                  : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
              <span>Escalated Only</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Asset Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        <div className="max-h-[600px] overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 sticky top-0 border-b border-slate-200 font-medium">
              <tr>
                <th className="p-3">Asset ID</th>
                <th className="p-3">Serial Number</th>
                <th className="p-3">Model</th>
                <th className="p-3">Facility</th>
                <th className="p-3 text-center">Firmware</th>
                <th className="p-3 text-right">Repairs (Fleet)</th>
                <th className="p-3">Subsystem Alert Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredAssets.length > 0 ? (
                filteredAssets.map((asset) => {
                  const stats = assetStats[asset.asset_id];
                  const isEscalated = stats?.hasEscalation;

                  return (
                    <tr
                      key={asset.asset_id}
                      className={`hover:bg-slate-50 transition-colors ${
                        isEscalated ? 'bg-red-50/20' : ''
                      }`}
                    >
                      <td className="p-3 font-mono font-bold text-slate-900">
                        {asset.asset_id}
                      </td>
                      <td className="p-3 font-mono text-slate-600">
                        {asset.serial_number}
                      </td>
                      <td className="p-3">
                        <span className="font-semibold text-slate-800">{asset.device_model}</span>
                      </td>
                      <td className="p-3 text-slate-600">{asset.facility}</td>
                      <td className="p-3 text-center font-mono">
                        <span
                          className={`px-1.5 py-0.5 rounded text-2xs ${
                            asset.firmware_version === '3.2'
                              ? 'bg-amber-100 text-amber-800 font-semibold'
                              : 'text-slate-700 bg-slate-100'
                          }`}
                        >
                          v{asset.firmware_version}
                        </span>
                      </td>
                      <td className="p-3 text-right font-mono font-medium tabular-nums">
                        {stats?.totalRepairs || 0}
                      </td>
                      <td className="p-3">
                        {isEscalated ? (
                          <span className="inline-flex items-center gap-1 text-red-700 font-semibold text-2xs bg-red-100 px-2 py-0.5 rounded font-mono">
                            <ShieldAlert className="w-3 h-3 text-red-600" />
                            <span>ESCALATION: {stats?.badgeText}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 text-2xs">Routine Maintenance</span>
                        )}
                      </td>
                      <td className="p-3 text-right space-x-2">
                        <button
                          onClick={() => setSelectedAsset(asset)}
                          className="px-2 py-1 text-2xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 transition-colors"
                        >
                          History
                        </button>
                        <button
                          onClick={() =>
                            onSelectAssetForDiagnosis({
                              model: asset.device_model,
                              firmware: asset.firmware_version,
                              errorCode: 'E-102',
                              reportedProblem: 'Occlusion alarm or delivery issue',
                              assetId: asset.asset_id,
                              facility: asset.facility,
                            })
                          }
                          className="px-2 py-1 text-2xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors"
                        >
                          Diagnose
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">
                    No matching assets found for filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Asset Modal / Drawer */}
      {selectedAsset && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-2xs font-mono text-emerald-400 font-semibold uppercase">
                  Asset Maintenance Record
                </span>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span>{selectedAsset.asset_id}</span>
                  <span className="text-xs font-normal text-slate-300">
                    ({selectedAsset.device_model} · SN: {selectedAsset.serial_number})
                  </span>
                </h3>
              </div>
              <button
                onClick={() => setSelectedAsset(null)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800"
              >
                Close
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {/* Asset specs strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded border border-slate-200 font-mono">
                <div>
                  <span className="text-slate-500 block text-2xs">FACILITY</span>
                  <span className="font-bold text-slate-900">{selectedAsset.facility}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-2xs">FIRMWARE</span>
                  <span className="font-bold text-slate-900">v{selectedAsset.firmware_version}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-2xs">TOTAL WORK ORDERS</span>
                  <span className="font-bold text-slate-900">{selectedAssetWorkOrders.length}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-2xs">ESCALATION STATUS</span>
                  <span className={assetStats[selectedAsset.asset_id]?.hasEscalation ? 'font-bold text-red-600' : 'text-emerald-700 font-semibold'}>
                    {assetStats[selectedAsset.asset_id]?.hasEscalation ? `ESCALATION: ${assetStats[selectedAsset.asset_id]?.badgeText}` : 'Nominal'}
                  </span>
                </div>
              </div>

              {/* Subsystem counts breakdown */}
              <div>
                <h4 className="font-bold text-slate-900 uppercase text-2xs tracking-wider mb-1.5">
                  Repairs by Subsystem (12-Month & Lifetime):
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {Object.entries(assetStats[selectedAsset.asset_id]?.subsystemCounts || {}).map(([sub, lifetimeCnt]) => {
                    if (sub === 'Use Error / None') return null;
                    const c12 = assetStats[selectedAsset.asset_id]?.subsystemCounts12m[sub as SubsystemType] || 0;
                    return (
                      <div
                        key={sub}
                        className={`p-1.5 rounded border text-2xs flex items-center justify-between ${
                          c12 >= 3 ? 'bg-red-50 border-red-200 text-red-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <span className="truncate">{sub}</span>
                        <span className="font-mono">{c12} in last 12 months ({lifetimeCnt} lifetime)</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Work Order List */}
              <div>
                <h4 className="font-bold text-slate-900 uppercase text-2xs tracking-wider mb-2">
                  Work Order History ({selectedAssetWorkOrders.length} records):
                </h4>
                {selectedAssetWorkOrders.length > 0 ? (
                  <div className="border border-slate-200 rounded overflow-hidden">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 font-medium">
                        <tr>
                          <th className="p-2">WO #</th>
                          <th className="p-2">Date</th>
                          <th className="p-2">Error</th>
                          <th className="p-2">Reported Problem</th>
                          <th className="p-2">Failed Component</th>
                          <th className="p-2">FTF</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-mono">
                        {selectedAssetWorkOrders.map((wo) => (
                          <tr key={wo.work_order_id} className="hover:bg-slate-50">
                            <td className="p-2 font-bold text-slate-900">{wo.work_order_id}</td>
                            <td className="p-2 text-slate-600">{wo.date_reported}</td>
                            <td className="p-2 text-slate-700">{wo.error_code}</td>
                            <td className="p-2 font-sans text-slate-800">{wo.reported_problem}</td>
                            <td className="p-2 font-sans text-slate-700">{wo.failed_component}</td>
                            <td className="p-2">
                              <span
                                className={`px-1 rounded text-2xs font-bold ${
                                  wo.first_time_fix === 'Y'
                                    ? 'text-emerald-700 bg-emerald-100'
                                    : 'text-red-700 bg-red-100'
                                }`}
                              >
                                {wo.first_time_fix}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded text-slate-500 italic">
                    No work orders recorded for this unit.
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-2xs text-slate-500 font-mono">
                Asset ID: {selectedAsset.asset_id}
              </span>
              <button
                onClick={() => {
                  const lastWo = selectedAssetWorkOrders[0];
                  onSelectAssetForDiagnosis({
                    model: selectedAsset.device_model,
                    firmware: selectedAsset.firmware_version,
                    errorCode: lastWo?.error_code || 'E-102',
                    reportedProblem: lastWo?.reported_problem || 'Suspected delivery or occlusion failure',
                    assetId: selectedAsset.asset_id,
                    facility: selectedAsset.facility,
                  });
                  setSelectedAsset(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors flex items-center gap-1.5"
              >
                <span>Load in Diagnostic Engine</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
