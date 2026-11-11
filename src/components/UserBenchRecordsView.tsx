import React, { useState, useEffect } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  ExternalLink,
  FilePlus,
  LogIn,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  User,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import {
  SavedDiagnosticCase,
  SavedUserWorkOrder,
  subscribeDiagnosticCases,
  subscribeUserWorkOrders,
  deleteDiagnosticCase,
  saveUserWorkOrder,
} from '../services/userDataService.ts';
import { DiagnosticCaseInput, WorkOrder } from '../types/index.ts';

interface UserBenchRecordsViewProps {
  onSelectAssetForDiagnosis?: (input: DiagnosticCaseInput) => void;
  onLoadWorkOrderIntoDiagnosis?: (wo: WorkOrder) => void;
}

export const UserBenchRecordsView: React.FC<UserBenchRecordsViewProps> = ({
  onSelectAssetForDiagnosis,
  onLoadWorkOrderIntoDiagnosis,
}) => {
  const { user, userProfile, signIn } = useAuth();
  const [savedCases, setSavedCases] = useState<SavedDiagnosticCase[]>([]);
  const [userWorkOrders, setUserWorkOrders] = useState<SavedUserWorkOrder[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'cases' | 'workorders'>('cases');

  // New Work Order Modal Form
  const [isNewWoOpen, setIsNewWoOpen] = useState(false);
  const [woAssetId, setWoAssetId] = useState('PM-1037');
  const [woErrorCode, setWoErrorCode] = useState('EV-101');
  const [woFailedComponent, setWoFailedComponent] = useState('Pressure Transducer Assembly');
  const [woRootCause, setWoRootCause] = useState('Wheatstone bridge baseline zero offset shift');
  const [woTechFindings, setWoTechFindings] = useState('Zero offset exceeded +0.5 psi threshold during initial PVT.');
  const [woFirstTimeFix, setWoFirstTimeFix] = useState<'Y' | 'N'>('Y');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!user) {
      setSavedCases([]);
      setUserWorkOrders([]);
      return;
    }

    const unsubCases = subscribeDiagnosticCases(user.uid, (cases) => {
      setSavedCases(cases);
    });

    const unsubWOs = subscribeUserWorkOrders(user.uid, (wos) => {
      setUserWorkOrders(wos);
    });

    return () => {
      unsubCases();
      unsubWOs();
    };
  }, [user]);

  const handleDeleteCase = async (caseId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    try {
      await deleteDiagnosticCase(user.uid, caseId);
    } catch (err) {
      console.error('Failed to delete case:', err);
    }
  };

  const handleCreateWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await saveUserWorkOrder(user.uid, {
        workOrderId: `WO-BENCH-${Math.floor(10000 + Math.random() * 90000)}`,
        assetId: woAssetId.trim().toUpperCase(),
        errorCode: woErrorCode,
        failedComponent: woFailedComponent,
        rootCause: woRootCause,
        techFindings: woTechFindings,
        firstTimeFix: woFirstTimeFix,
        status: 'Bench Complete / PVT Passed',
      });
      setIsNewWoOpen(false);
      // Reset form
      setWoTechFindings('');
    } catch (err) {
      console.error('Failed to create work order:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto my-8 p-8 bg-white border border-slate-200 rounded-xl text-center shadow-xs space-y-4">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
          <Database className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900">Personal Technician Database</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Sign in with Google to persistently store your bench diagnostic evaluations, log custom work orders, and manage locked-out pump modules across sessions.
          </p>
        </div>
        <button
          onClick={() => signIn()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-emerald-400 font-bold text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
        >
          <LogIn className="w-4 h-4 text-emerald-400" />
          <span>Sign In with Google</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-6">
      {/* Technician Bench Header */}
      <div className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center font-mono font-bold">
            {userProfile?.techId || 'T-104'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">Technician Bench Database</h2>
              <span className="px-2 py-0.5 rounded text-3xs font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-700/50">
                Firestore Scoped: {user.uid.slice(0, 8)}...
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Authenticated as <strong className="text-slate-200">{user.email}</strong> · Facility:{' '}
              <span className="text-slate-300">{userProfile?.facility || 'Synthetic Central Hospital'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 text-2xs font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-slate-300">Live Database Connected</span>
          </div>

          <button
            onClick={() => setIsNewWoOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs rounded-md shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Log Bench Work Order</span>
          </button>
        </div>
      </div>

      {/* Sub Tabs: Saved Evaluations vs Bench Work Orders */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('cases')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'cases'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Saved Diagnostic Evaluations ({savedCases.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('workorders')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'workorders'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FilePlus className="w-3.5 h-3.5" />
            <span>My Bench Work Orders ({userWorkOrders.length})</span>
          </button>
        </div>

        <span className="text-3xs font-mono text-slate-400 uppercase">
          Private to {userProfile?.techId || 'your account'}
        </span>
      </div>

      {/* Tab 1: Saved Diagnostic Evaluations */}
      {activeSubTab === 'cases' && (
        <div className="space-y-4">
          {savedCases.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center shadow-xs space-y-2">
              <Bookmark className="w-8 h-8 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">No saved evaluations yet</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Go to the <strong className="text-slate-700">Diagnose</strong> tab, enter an intake, run a diagnosis, and click &quot;Save Case to My Bench&quot; to preserve it here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedCases.map((c) => (
                <div
                  key={c.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-emerald-300 transition-all flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <strong className="text-sm font-mono font-bold text-slate-900">{c.assetId}</strong>
                        {c.isEscalation && (
                          <span className="px-1.5 py-0.5 rounded text-3xs font-mono font-bold bg-rose-100 text-rose-800">
                            Rule §3.1
                          </span>
                        )}
                      </div>
                      <button
                        onClick={(e) => handleDeleteCase(c.id, e)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors"
                        title="Delete saved case"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-3xs font-mono text-slate-500">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                        {c.errorCode}
                      </span>
                      <span>{c.firmware}</span>
                    </div>

                    <p className="text-xs text-slate-700 line-clamp-2 leading-relaxed">
                      {c.reportedProblem || 'No clinical description provided'}
                    </p>

                    {c.topCause && (
                      <div className="text-2xs bg-slate-50 p-2 rounded border border-slate-100 font-sans">
                        <span className="text-slate-400 font-mono text-3xs uppercase block">Top Cause</span>
                        <strong className="text-slate-800">{c.topCause}</strong>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-3xs font-mono text-slate-400">
                    <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                    <button
                      onClick={() => {
                        onSelectAssetForDiagnosis?.({
                          model: '8100',
                          firmware: c.firmware || '9.14.0-sim',
                          errorCode: c.errorCode || 'NONE',
                          reportedProblem: c.reportedProblem || '',
                          assetId: c.assetId,
                          technicianNotes: c.technicianNotes || '',
                        });
                      }}
                      className="inline-flex items-center gap-1 text-emerald-700 font-bold hover:text-emerald-800 cursor-pointer text-xs"
                    >
                      <span>Load into Diagnose</span>
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: User Bench Work Orders */}
      {activeSubTab === 'workorders' && (
        <div className="space-y-4">
          {userWorkOrders.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center shadow-xs space-y-2">
              <FilePlus className="w-8 h-8 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">No custom work orders logged yet</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Log repairs and recalibrations performed at your bench. These are securely saved in your Firestore database.
              </p>
              <button
                onClick={() => setIsNewWoOpen(true)}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-md shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Work Order</span>
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-slate-600 text-3xs uppercase font-bold tracking-wider">
                    <tr>
                      <th className="py-2.5 px-4">WO Number</th>
                      <th className="py-2.5 px-4">Asset ID</th>
                      <th className="py-2.5 px-4">Event Code</th>
                      <th className="py-2.5 px-4">Failed Component</th>
                      <th className="py-2.5 px-4">Root Cause / Findings</th>
                      <th className="py-2.5 px-4">First-Time Fix</th>
                      <th className="py-2.5 px-4">Date Logged</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {userWorkOrders.map((wo) => (
                      <tr key={wo.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-4 font-bold text-slate-900">{wo.workOrderId}</td>
                        <td className="py-2.5 px-4">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 font-bold text-slate-800">
                            {wo.assetId}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-rose-700 font-bold">{wo.errorCode}</td>
                        <td className="py-2.5 px-4 font-sans">{wo.failedComponent}</td>
                        <td className="py-2.5 px-4 font-sans max-w-xs truncate" title={wo.techFindings}>
                          {wo.rootCause || wo.techFindings}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-1.5 py-0.5 rounded text-3xs font-bold ${
                              wo.firstTimeFix === 'Y'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {wo.firstTimeFix}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-slate-400 text-3xs">
                          {new Date(wo.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: Create Work Order */}
      {isNewWoOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-300 max-w-md w-full p-5 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <FilePlus className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Log Bench Work Order</h3>
              </div>
              <button
                onClick={() => setIsNewWoOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateWorkOrder} className="space-y-3 text-xs">
              <div>
                <label className="block text-2xs font-bold uppercase text-slate-600 mb-1">
                  Pump Module Asset ID
                </label>
                <input
                  type="text"
                  required
                  value={woAssetId}
                  onChange={(e) => setWoAssetId(e.target.value)}
                  placeholder="e.g. PM-1037"
                  className="w-full font-mono bg-slate-50 border border-slate-300 rounded-md px-3 py-1.5 text-slate-900 focus:outline-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-2xs font-bold uppercase text-slate-600 mb-1">
                    Event Code
                  </label>
                  <select
                    value={woErrorCode}
                    onChange={(e) => setWoErrorCode(e.target.value)}
                    className="w-full font-mono bg-slate-50 border border-slate-300 rounded-md px-2 py-1.5 text-slate-900 focus:outline-emerald-500"
                  >
                    <option value="EV-101">EV-101</option>
                    <option value="EV-112">EV-112</option>
                    <option value="EV-118">EV-118</option>
                    <option value="EV-124">EV-124</option>
                    <option value="EV-131">EV-131</option>
                    <option value="EV-140">EV-140</option>
                    <option value="EV-155">EV-155</option>
                    <option value="NONE">NONE</option>
                  </select>
                </div>

                <div>
                  <label className="block text-2xs font-bold uppercase text-slate-600 mb-1">
                    First-Time Fix?
                  </label>
                  <select
                    value={woFirstTimeFix}
                    onChange={(e) => setWoFirstTimeFix(e.target.value as 'Y' | 'N')}
                    className="w-full bg-slate-50 border border-slate-300 rounded-md px-2 py-1.5 text-slate-900 focus:outline-emerald-500"
                  >
                    <option value="Y">Y - Resolved on first attempt</option>
                    <option value="N">N - Recurrent failure / re-work</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-2xs font-bold uppercase text-slate-600 mb-1">
                  Failed Component
                </label>
                <input
                  type="text"
                  value={woFailedComponent}
                  onChange={(e) => setWoFailedComponent(e.target.value)}
                  placeholder="e.g. Downstream Pressure Sensor Assembly"
                  className="w-full bg-slate-50 border border-slate-300 rounded-md px-3 py-1.5 text-slate-900 focus:outline-emerald-500"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold uppercase text-slate-600 mb-1">
                  Root Cause
                </label>
                <input
                  type="text"
                  value={woRootCause}
                  onChange={(e) => setWoRootCause(e.target.value)}
                  placeholder="e.g. Transducer diaphragm fatigue"
                  className="w-full bg-slate-50 border border-slate-300 rounded-md px-3 py-1.5 text-slate-900 focus:outline-emerald-500"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold uppercase text-slate-600 mb-1">
                  Technician Findings & Bench Action
                </label>
                <textarea
                  rows={2}
                  value={woTechFindings}
                  onChange={(e) => setWoTechFindings(e.target.value)}
                  placeholder="Details of calibration, parts replaced, or PVT validation..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500 leading-normal"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewWoOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-md shadow-xs transition-colors cursor-pointer"
                >
                  {isSubmitting ? 'Saving to Cloud...' : 'Save to Firestore'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
