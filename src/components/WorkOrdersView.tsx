import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Filter,
  Search,
  User,
  Wrench,
  XCircle,
} from 'lucide-react';
import { repairs } from '../services/diagnosticEngine.ts';
import { WorkOrder } from '../types/index.ts';

interface WorkOrdersViewProps {
  onLoadWorkOrderIntoDiagnosis: (wo: WorkOrder) => void;
}

export const WorkOrdersView: React.FC<WorkOrdersViewProps> = ({
  onLoadWorkOrderIntoDiagnosis,
}) => {
  const [search, setSearch] = useState<string>('');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [ftfFilter, setFtfFilter] = useState<string>('all');
  const [codeFilter, setCodeFilter] = useState<string>('all');
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null);

  const errorCodesList = useMemo(() => {
    const set = new Set<string>();
    repairs.forEach((r) => set.add(r.error_code));
    return Array.from(set).sort();
  }, []);

  const filteredRepairs = useMemo(() => {
    return repairs.filter((r) => {
      if (modelFilter !== 'all' && r.device_model !== modelFilter) return false;
      if (ftfFilter !== 'all' && r.first_time_fix !== ftfFilter) return false;
      if (codeFilter !== 'all' && r.error_code !== codeFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.work_order_id.toLowerCase().includes(q) ||
          r.asset_id.toLowerCase().includes(q) ||
          r.reported_problem.toLowerCase().includes(q) ||
          r.root_cause.toLowerCase().includes(q) ||
          r.technician_id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [search, modelFilter, ftfFilter, codeFilter]);

  const ftfFailCount = useMemo(() => {
    return repairs.filter((r) => r.first_time_fix === 'N').length;
  }, []);

  const dateRangeStr = useMemo(() => {
    if (!repairs || repairs.length === 0) return 'spanning November 2023 to October 2026';
    const validDates = repairs
      .map((r) => r.date_reported)
      .filter(Boolean)
      .sort();
    if (validDates.length === 0) return 'spanning November 2023 to October 2026';
    const start = new Date(validDates[0] + 'T00:00:00');
    const end = new Date(validDates[validDates.length - 1] + 'T00:00:00');
    const startMonth = start.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    const endMonth = end.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    return `spanning ${startMonth} to ${endMonth}`;
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Title & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Fleet Maintenance & Work Order Archive
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Audit history of {repairs.length} work orders {dateRangeStr} across 3 hospital facilities
          </p>
        </div>

        {/* Work Order KPI Strip */}
        <div className="flex items-center gap-3 text-xs font-mono bg-white p-2 border border-slate-200 rounded-lg shadow-xs">
          <div className="text-slate-600">
            Total Work Orders: <strong className="text-slate-900">{repairs.length}</strong>
          </div>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <div className="text-emerald-700 font-bold">
            First-Time Fix: {Math.round(((repairs.length - ftfFailCount) / repairs.length) * 100)}%
          </div>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <div className="text-amber-700 font-bold flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Misdiagnosis Returns: {ftfFailCount}</span>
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
              placeholder="Search by WO#, Asset ID, symptom, or root cause..."
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md pl-9 pr-3 py-2 text-slate-900 focus:outline-emerald-500"
            />
          </div>

          {/* Model Filter */}
          <div className="sm:col-span-2">
            <select
              value={modelFilter}
              onChange={(e) => setModelFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
            >
              <option value="all">All Models</option>
              <option value="8100">Model 8100</option>
            </select>
          </div>

          {/* Error Code Filter */}
          <div className="sm:col-span-3">
            <select
              value={codeFilter}
              onChange={(e) => setCodeFilter(e.target.value)}
              className="w-full text-xs font-mono bg-slate-50 border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
            >
              <option value="all">All Error Codes ({errorCodesList.length})</option>
              {errorCodesList.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          {/* First-Time Fix Filter */}
          <div className="sm:col-span-2">
            <select
              value={ftfFilter}
              onChange={(e) => setFtfFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
            >
              <option value="all">All Fix Results</option>
              <option value="Y">FTF Passed (Y)</option>
              <option value="N">Misdiagnosed / Repeat (N)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        <div className="max-h-[600px] overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 sticky top-0 border-b border-slate-200 font-medium">
              <tr>
                <th className="p-3">Work Order</th>
                <th className="p-3">Reported</th>
                <th className="p-3">Asset ID</th>
                <th className="p-3">Model</th>
                <th className="p-3">Error Code</th>
                <th className="p-3">Reported Problem</th>
                <th className="p-3">Root Cause</th>
                <th className="p-3 text-center">FTF</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono">
              {filteredRepairs.length > 0 ? (
                filteredRepairs.map((wo) => {
                  const isFtfFail = wo.first_time_fix === 'N';

                  return (
                    <tr
                      key={wo.work_order_id}
                      className={`hover:bg-slate-50 transition-colors ${
                        isFtfFail ? 'bg-amber-50/40' : ''
                      }`}
                    >
                      <td className="p-3 font-bold text-slate-900">
                        {wo.work_order_id}
                        {wo.related_prior_wo && (
                          <span className="block text-2xs font-normal text-slate-500">
                            Prior: {wo.related_prior_wo}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-slate-600 font-sans">
                        {wo.date_reported}
                      </td>
                      <td className="p-3 font-bold text-emerald-800">
                        {wo.asset_id}
                      </td>
                      <td className="p-3 font-sans font-medium text-slate-700">
                        {wo.device_model}
                      </td>
                      <td className="p-3 text-slate-900 font-bold">
                        {wo.error_code}
                      </td>
                      <td
                        className="p-3 font-sans text-slate-800 max-w-xs truncate cursor-help"
                        title={`Tech finding: "${wo.tech_findings}"`}
                      >
                        {wo.reported_problem}
                      </td>
                      <td
                        className="p-3 font-sans text-slate-700 max-w-xs truncate cursor-help"
                        title={`Tech finding: "${wo.tech_findings}"`}
                      >
                        {wo.root_cause}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-1.5 py-0.5 rounded text-2xs font-bold ${
                            wo.first_time_fix === 'Y'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {wo.first_time_fix}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1.5">
                        <button
                          onClick={() => setSelectedWO(wo)}
                          className="px-2 py-1 text-2xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 font-sans transition-colors"
                        >
                          Details
                        </button>
                        <button
                          onClick={() => onLoadWorkOrderIntoDiagnosis(wo)}
                          className="px-2 py-1 text-2xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded font-sans transition-colors"
                        >
                          Re-Diagnose
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500 font-sans">
                    No work orders matched filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Work Order Detail Modal */}
      {selectedWO && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-2xs font-mono text-emerald-400 font-semibold uppercase">
                  Work Order Inspection
                </span>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span>{selectedWO.work_order_id}</span>
                  <span className="text-xs font-normal text-slate-300 font-mono">
                    (Asset: {selectedWO.asset_id} · {selectedWO.device_model})
                  </span>
                </h3>
              </div>
              <button
                onClick={() => setSelectedWO(null)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800"
              >
                Close
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs font-sans">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded border border-slate-200 font-mono">
                <div>
                  <span className="text-slate-500 block text-2xs">REPORTED DATE</span>
                  <span className="font-bold text-slate-900">{selectedWO.date_reported}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-2xs">RETURNED SERVICE</span>
                  <span className="font-bold text-slate-900">{selectedWO.date_returned_to_service}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-2xs">DOWNTIME</span>
                  <span className="font-bold text-slate-900">{selectedWO.downtime_days} days</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-2xs">TECHNICIAN</span>
                  <span className="font-bold text-slate-900">{selectedWO.technician_id}</span>
                </div>
              </div>

              <div>
                <span className="text-2xs font-bold uppercase tracking-wider text-slate-500 block">
                  Reported Problem:
                </span>
                <p className="text-slate-900 font-semibold mt-0.5">{selectedWO.reported_problem}</p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-2xs font-bold uppercase tracking-wider text-slate-500 block">
                    Tech Findings:
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-2xs font-semibold cursor-help border ${
                      selectedWO.tech_findings.toLowerCase().includes('confirm')
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                    title={`Exact Tech Finding: "${selectedWO.tech_findings}"`}
                  >
                    {selectedWO.tech_findings.toLowerCase().includes('confirm')
                      ? 'Confirms root cause'
                      : 'Consistent with root cause'}
                  </span>
                </div>
                <p
                  className="text-slate-800 bg-slate-50 p-2 rounded border border-slate-200 mt-0.5 cursor-help"
                  title={`Exact Tech Finding: "${selectedWO.tech_findings}"`}
                >
                  {selectedWO.tech_findings}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-2xs font-bold uppercase tracking-wider text-slate-500 block">
                    Failed Component:
                  </span>
                  <span className="text-slate-900 font-medium">{selectedWO.failed_component}</span>
                </div>
                <div>
                  <span className="text-2xs font-bold uppercase tracking-wider text-slate-500 block">
                    Root Cause:
                  </span>
                  <span className="text-slate-900 font-medium">{selectedWO.root_cause}</span>
                </div>
              </div>

              <div>
                <span className="text-2xs font-bold uppercase tracking-wider text-slate-500 block">
                  Repair Action:
                </span>
                <p className="text-slate-900 font-mono mt-0.5">{selectedWO.repair_action}</p>
              </div>

              {selectedWO.part_number && (
                <div className="bg-emerald-50/70 p-2.5 rounded border border-emerald-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-2xs font-bold text-emerald-800 uppercase block">Part Replaced</span>
                    <span className="font-mono font-bold text-slate-900">{selectedWO.part_number}</span> · {selectedWO.part_description}
                  </div>
                  <span className="font-mono text-emerald-800 font-bold">Qty: {selectedWO.qty}</span>
                </div>
              )}

              <div className="space-y-1">
                <span className="text-2xs font-bold uppercase tracking-wider text-slate-500 block">
                  Post-Repair Tests Completed:
                </span>
                <p className="text-slate-700 font-mono text-2xs leading-relaxed bg-slate-50 p-2 rounded border border-slate-200">
                  {selectedWO.post_repair_tests} (Result: {selectedWO.test_result})
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-2xs text-slate-500 font-mono">
                FTF: {selectedWO.first_time_fix === 'Y' ? 'Passed' : 'Failed (Repeat Repair)'}
              </span>
              <button
                onClick={() => {
                  onLoadWorkOrderIntoDiagnosis(selectedWO);
                  setSelectedWO(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors flex items-center gap-1.5"
              >
                <span>Run Fault Finder with this WO</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
