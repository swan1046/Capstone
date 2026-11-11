import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Clock,
  Briefcase,
  HelpCircle,
  Search,
  Plus,
  ArrowRight,
  Trash2,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Database,
  LogIn,
  Filter,
  FileText,
  ChevronDown,
  ChevronUp,
  Tag,
  Activity,
  ArrowLeft,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import {
  SavedBenchSession,
  subscribeBenchSessions,
  deleteBenchSession,
  saveBenchSession,
} from '../services/userDataService.ts';
import { DiagnosticCaseInput } from '../types/index.ts';

interface BenchHistoryViewProps {
  onNavigateTab: (tab: string) => void;
  onSelectCasePreset: (preset: DiagnosticCaseInput) => void;
}

// Built-in reference sessions from the synthetic hospital depot
const DEFAULT_BENCH_SESSIONS: Array<Omit<SavedBenchSession, 'id' | 'userId' | 'createdAt' | 'updatedAt'>> = [
  {
    date: '2026-11-10T14:30:00.000Z',
    jobTitle: 'Biomedical Equipment Technician (BMET II) — Infusion Systems',
    questionsSummary: '3 clinical intake questions generated to clarify intermittent infusion stopping without error code.',
    questionsGenerated: [
      'Which channel (A, B, C, or D) was the module assigned to when the issue occurred?',
      'Did the issue occur immediately upon attaching/powering on, or during an active drug infusion?',
      'Was any fluid spill, medication residue, or physical drop observed prior to removing the pump from 4W ICU?',
    ],
    assetId: 'PM-1035',
    errorCode: 'NONE',
    reportedProblem: 'Pump stopped running during piggyback; nurse reports alarm tone but screen was cleared by floor.',
    topCause: 'Fluid ingress into optical Flo-Stop interlock sensor',
    notes: 'Floor note lacks error code. Clinical intake questions sent to 4W ICU charge nurse before tear-down.',
  },
  {
    date: '2026-11-08T11:15:00.000Z',
    jobTitle: 'Senior Clinical Engineering Specialist — Depot Support',
    questionsSummary: '4 technical verification questions generated for Rule §3.1 chronic pressure subsystem recurrence.',
    questionsGenerated: [
      'Does transducer baseline zero-offset exceed the +0.50 psi drift limit during initial bench gauge check?',
      'Has upper or lower door hinge pin developed vertical play greater than 0.015 inches?',
      'Was dedicated calibrated administration set verified at 125 mL/hr without tubing cold-stiffness?',
      'Has supervisor sign-off for depot teardown been documented per Rule §3.1?',
    ],
    assetId: 'PM-1037',
    errorCode: 'EV-101',
    reportedProblem: 'Check IV set alarm; alarmed repeatedly with primed 20-drop gravity tubing.',
    topCause: 'Downstream pressure transducer bridge thermal drift & hinge pin wear',
    notes: 'Fourth pressure repair in 12 months. Routine recalibration suspended per safety mandate §3.1.',
  },
  {
    date: '2026-11-04T09:45:00.000Z',
    jobTitle: 'Biomedical Equipment Technician (BMET I)',
    questionsSummary: '3 channel connectivity & firmware questions generated for intermittent communication drop.',
    questionsGenerated: [
      'Does EV-140 communication disconnect persist when module is shifted from Channel A to Channel B?',
      'Are left and right IUI bus connector gold pins free of oxidation, bent leaves, or dried IV cleaner?',
      'Is module firmware at 9.12.1-sim exhibiting known channel flash timing parity bug?',
    ],
    assetId: 'PM-1010',
    errorCode: 'EV-140',
    reportedProblem: 'Channel communication failure during medication delivery on PCU-8015.',
    topCause: 'IUI bus connector gold pin oxidation & FW 9.12.1-sim timing sensitivity',
    notes: 'Cleaned IUI leaf springs with 70% IPA swab. PVT inter-channel communication verified pass.',
  },
  {
    date: '2026-10-29T16:20:00.000Z',
    jobTitle: 'Lead Biomedical Quality Engineer',
    questionsSummary: '3 calibration tolerance questions generated following repeat first-time fix failure.',
    questionsGenerated: [
      'Did initial gravimetric rate accuracy pass within 10.0 g ± 5% (9.50 – 10.50 g band)?',
      'What was the zero-offset psi reading before recalibration was attempted?',
      'Why did calibration fail to hold past 84 operational days during previous repair cycle?',
    ],
    assetId: 'PM-1054',
    errorCode: 'EV-102',
    reportedProblem: 'Patient-side occlusion alarm triggering at low flow rate (25 mL/hr).',
    topCause: 'Transducer diaphragm Wheatstone bridge hysteresis',
    notes: 'Identified Calibration Trap #1: recalibration was performed instead of required transducer replacement.',
  },
];

export const BenchHistoryView: React.FC<BenchHistoryViewProps> = ({
  onNavigateTab,
  onSelectCasePreset,
}) => {
  const { user, userProfile, signIn } = useAuth();
  const [firestoreSessions, setFirestoreSessions] = useState<SavedBenchSession[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJobTitle, setSelectedJobTitle] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedQuestionsId, setExpandedQuestionsId] = useState<string | null>(null);

  // Subscribe to real-time user bench sessions from Firestore
  useEffect(() => {
    if (!user) {
      setFirestoreSessions([]);
      return;
    }

    const unsub = subscribeBenchSessions(user.uid, (sessions) => {
      setFirestoreSessions(sessions);
    });

    return () => unsub();
  }, [user]);

  // Combine user's Firestore sessions with default reference sessions
  const allSessions = useMemo(() => {
    if (firestoreSessions.length > 0) {
      return firestoreSessions;
    }
    // If user has not created any sessions yet, show the reference sessions
    return DEFAULT_BENCH_SESSIONS.map((ds, idx) => ({
      ...ds,
      id: `ref-session-${idx}`,
      userId: 'reference-archive',
      createdAt: ds.date,
      updatedAt: ds.date,
    })) as SavedBenchSession[];
  }, [firestoreSessions]);

  // Extract unique job titles for filter dropdown
  const uniqueJobTitles = useMemo(() => {
    const set = new Set<string>();
    allSessions.forEach((s) => {
      if (s.jobTitle) set.add(s.jobTitle);
    });
    return Array.from(set);
  }, [allSessions]);

  // Filter sessions by search query and job title
  const filteredSessions = useMemo(() => {
    return allSessions.filter((s) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        (s.assetId && s.assetId.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.jobTitle && s.jobTitle.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.questionsSummary && s.questionsSummary.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.reportedProblem && s.reportedProblem.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.questionsGenerated && s.questionsGenerated.some((q) => q.toLowerCase().includes(searchQuery.toLowerCase())));

      const matchesJobTitle = selectedJobTitle === 'all' || s.jobTitle === selectedJobTitle;

      return matchesSearch && matchesJobTitle;
    });
  }, [allSessions, searchQuery, selectedJobTitle]);

  const handleCopyQuestions = (session: SavedBenchSession) => {
    const text = `Bench Session Questions (${session.jobTitle} · ${new Date(session.date).toLocaleDateString()}):\n` +
      session.questionsGenerated.map((q, i) => `${i + 1}. ${q}`).join('\n');
    navigator.clipboard.writeText(text);
    setCopiedId(session.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDeleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    try {
      await deleteBenchSession(user.uid, sessionId);
    } catch (err) {
      console.error('Failed to delete bench session:', err);
    }
  };

  const handleResumeSession = (session: SavedBenchSession) => {
    onSelectCasePreset({
      model: '8100',
      firmware: '9.14.0-sim',
      errorCode: session.errorCode || 'NONE',
      reportedProblem: session.reportedProblem || '',
      assetId: session.assetId || 'PM-1037',
      technicianNotes: session.notes || '',
    });
    onNavigateTab('diagnostics');
  };

  const formatDisplayDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }) + ' · ' + d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Navigation & Context Bar: Simple Switcher between Main Workbench and History */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigateTab('home')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            title="Return to Main Fleet Workbench"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600" />
            <span>Main Workspace</span>
          </button>

          <div className="h-5 w-px bg-slate-200 hidden sm:block"></div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                Bench Sessions History
              </h1>
              <span className="px-2 py-0.5 rounded-full text-3xs font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                {filteredSessions.length} {filteredSessions.length === 1 ? 'Session' : 'Sessions'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Review past troubleshooting evaluations, assigned technician job titles, and generated technical inquiry questions.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          {user ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-2xs font-mono text-slate-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>{userProfile?.techId || 'BMET'}</span>
              <span className="text-slate-300">|</span>
              <span className="text-emerald-700 font-bold">Cloud Synced</span>
            </div>
          ) : (
            <button
              onClick={() => signIn()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-600" />
              <span>Sign In to Sync</span>
            </button>
          )}

          <button
            onClick={() => {
              onNavigateTab('diagnostics');
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>New Bench Session</span>
          </button>
        </div>
      </div>

      {/* Search and Job Title Filter Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Pump Asset ID (e.g. PM-1037), Job Title, or question keywords..."
            className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-slate-900 focus:outline-emerald-500 focus:bg-white transition-all font-sans"
          />
        </div>

        {/* Job Title Filter Dropdown */}
        <div className="flex items-center gap-2 shrink-0">
          <Briefcase className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="text-2xs font-bold text-slate-600 uppercase font-mono hidden sm:inline">
            Job Title:
          </span>
          <select
            value={selectedJobTitle}
            onChange={(e) => setSelectedJobTitle(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-emerald-500 cursor-pointer font-sans"
          >
            <option value="all">All Job Titles ({allSessions.length})</option>
            {uniqueJobTitles.map((title) => (
              <option key={title} value={title}>
                {title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sessions List */}
      {filteredSessions.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <HelpCircle className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">No bench sessions found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No past sessions match your search criteria. Clear filters or run a new diagnostic evaluation from the main workbench.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedJobTitle('all');
            }}
            className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSessions.map((session) => {
            const isExpanded = expandedQuestionsId === session.id;
            const isUserSession = firestoreSessions.some((fs) => fs.id === session.id);

            return (
              <div
                key={session.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:border-slate-300 transition-all space-y-4"
              >
                {/* Header: Date, Job Title Badge, and Action Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Date */}
                    <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-slate-900">
                      <Calendar className="w-4 h-4 text-emerald-600" />
                      <span>{formatDisplayDate(session.date)}</span>
                    </div>

                    <span className="text-slate-300">·</span>

                    {/* Job Title */}
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-900 border border-indigo-200 text-xs font-semibold">
                      <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{session.jobTitle}</span>
                    </div>

                    {/* Asset ID & Error Code Chip */}
                    {session.assetId && (
                      <span className="px-2 py-0.5 rounded text-3xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {session.assetId} {session.errorCode ? `· ${session.errorCode}` : ''}
                      </span>
                    )}

                    {isUserSession && (
                      <span className="px-2 py-0.5 rounded text-3xs font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        My Bench
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleCopyQuestions(session)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-2xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                      title="Copy all generated questions to clipboard"
                    >
                      {copiedId === session.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700 font-bold">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-slate-500" />
                          <span>Copy Questions</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleResumeSession(session)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-colors shadow-2xs cursor-pointer"
                    >
                      <span>Load in Diagnose</span>
                      <RotateCcw className="w-3 h-3" />
                    </button>

                    {isUserSession && user && (
                      <button
                        onClick={(e) => handleDeleteSession(session.id, e)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Delete session"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Main Content: Questions Summary & Generated Questions */}
                <div className="space-y-3">
                  {/* Summary of Questions Generated */}
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-2xs font-mono font-bold uppercase tracking-wider text-slate-700">
                        <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Summary of Generated Questions</span>
                      </div>
                      <span className="text-3xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        {session.questionsGenerated.length} {session.questionsGenerated.length === 1 ? 'Question' : 'Questions'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 font-medium leading-relaxed">
                      {session.questionsSummary ||
                        `Generated ${session.questionsGenerated.length} technical inquiry questions for ${session.assetId || 'module'} verification.`}
                    </p>
                  </div>

                  {/* Generated Questions List (Collapsible / Full) */}
                  <div className="space-y-2">
                    <button
                      onClick={() => setExpandedQuestionsId(isExpanded ? null : session.id)}
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-emerald-700 transition-colors cursor-pointer"
                    >
                      <span>Detailed Questions Generated ({session.questionsGenerated.length}):</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                      )}
                    </button>

                    {session.questionsGenerated.length > 0 && (
                      <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-100 text-xs">
                        {(isExpanded ? session.questionsGenerated : session.questionsGenerated.slice(0, 3)).map((q, idx) => (
                          <div key={idx} className="p-2.5 flex items-start gap-2.5 hover:bg-slate-50/50 transition-colors">
                            <span className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center text-3xs font-mono font-bold shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span className="text-slate-800 font-sans leading-relaxed">{q}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {!isExpanded && session.questionsGenerated.length > 3 && (
                      <button
                        onClick={() => setExpandedQuestionsId(session.id)}
                        className="text-2xs text-slate-500 hover:text-emerald-700 italic pl-1 cursor-pointer"
                      >
                        + {session.questionsGenerated.length - 3} more{' '}
                        {session.questionsGenerated.length - 3 === 1 ? 'question' : 'questions'}. Click to expand.
                      </button>
                    )}
                  </div>

                  {/* Additional Session Notes / Diagnosed Cause */}
                  {(session.topCause || session.reportedProblem) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-2xs pt-1">
                      {session.reportedProblem && (
                        <div className="bg-slate-50/80 p-2 rounded border border-slate-200">
                          <span className="text-3xs font-mono uppercase text-slate-500 block">Reported Symptom</span>
                          <span className="text-slate-800 font-medium line-clamp-1">{session.reportedProblem}</span>
                        </div>
                      )}

                      {session.topCause && (
                        <div className="bg-slate-50/80 p-2 rounded border border-slate-200">
                          <span className="text-3xs font-mono uppercase text-slate-500 block">Diagnosed Cause</span>
                          <span className="text-slate-800 font-medium line-clamp-1">{session.topCause}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
