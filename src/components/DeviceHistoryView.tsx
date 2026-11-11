import React, { useState } from 'react';
import { AssetRegistryView } from './AssetRegistryView.tsx';
import { WorkOrdersView } from './WorkOrdersView.tsx';
import { UserBenchRecordsView } from './UserBenchRecordsView.tsx';
import { DiagnosticCaseInput, WorkOrder } from '../types/index.ts';
import { Cpu, FileText, Layers, Database, UserCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';

interface DeviceHistoryViewProps {
  onSelectAssetForDiagnosis: (input: DiagnosticCaseInput) => void;
  onLoadWorkOrderIntoDiagnosis: (wo: WorkOrder) => void;
}

export const DeviceHistoryView: React.FC<DeviceHistoryViewProps> = ({
  onSelectAssetForDiagnosis,
  onLoadWorkOrderIntoDiagnosis,
}) => {
  const { user } = useAuth();
  const [section, setSection] = useState<'assets' | 'workorders' | 'mybench' | 'both'>('assets');

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar between Asset Registry, Work Orders, and My Bench Database */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono">
              Device History & Fleet Records
            </span>
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-medium gap-0.5">
            <button
              onClick={() => setSection('assets')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                section === 'assets'
                  ? 'bg-white text-slate-900 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-emerald-600" />
              <span>Asset Registry</span>
            </button>

            <button
              onClick={() => setSection('workorders')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                section === 'workorders'
                  ? 'bg-white text-slate-900 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-indigo-600" />
              <span>Work Orders Archive</span>
            </button>

            <button
              onClick={() => setSection('mybench')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer relative ${
                section === 'mybench'
                  ? 'bg-white text-slate-900 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>My Bench (Database)</span>
              {user && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 absolute top-1 right-1"></span>
              )}
            </button>

            <button
              onClick={() => setSection('both')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                section === 'both'
                  ? 'bg-white text-slate-900 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-amber-600" />
              <span>View Both</span>
            </button>
          </div>
        </div>
      </div>

      {/* Render sections */}
      <div className="space-y-10">
        {section === 'mybench' && (
          <UserBenchRecordsView
            onSelectAssetForDiagnosis={onSelectAssetForDiagnosis}
            onLoadWorkOrderIntoDiagnosis={onLoadWorkOrderIntoDiagnosis}
          />
        )}

        {(section === 'assets' || section === 'both') && (
          <section>
            {section === 'both' && (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
                <div className="border-b border-slate-200 pb-2">
                  <h2 className="text-lg font-bold text-slate-900">1. Pump Module Asset Registry</h2>
                </div>
              </div>
            )}
            <AssetRegistryView onSelectAssetForDiagnosis={onSelectAssetForDiagnosis} />
          </section>
        )}

        {(section === 'workorders' || section === 'both') && (
          <section>
            {section === 'both' && (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
                <div className="border-b border-slate-200 pb-2">
                  <h2 className="text-lg font-bold text-slate-900">2. Maintenance Work Order Archive</h2>
                </div>
              </div>
            )}
            <WorkOrdersView onLoadWorkOrderIntoDiagnosis={onLoadWorkOrderIntoDiagnosis} />
          </section>
        )}
      </div>
    </div>
  );
};
