import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, ClipboardList, History, LayoutGrid } from 'lucide-react';
import { AuthProvider } from './contexts/AuthContext.tsx';
import { Job, STEPS, loadJob, newJob, storeJob } from './job/jobModel.ts';
import { JobFlow } from './job/JobFlow.tsx';
import { BenchHome } from './screens/BenchHome.tsx';
import { FleetScreen } from './screens/FleetScreen.tsx';
import { HistoryScreen } from './screens/HistoryScreen.tsx';
import { GuideScreen } from './screens/GuideScreen.tsx';
import { LanguageProvider, LanguageSwitch, useLang } from './i18n/LanguageContext.tsx';

type Tab = 'bench' | 'fleet' | 'history' | 'guide';

const TABS: Array<{ id: Tab; label: string; title: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'bench', label: 'Bench', title: 'Bench', icon: ClipboardList },
  { id: 'fleet', label: 'Fleet', title: 'Fleet', icon: LayoutGrid },
  { id: 'history', label: 'History', title: 'History', icon: History },
  { id: 'guide', label: 'Guide', title: 'Service Guide', icon: BookOpen },
];

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </LanguageProvider>
  );
}

function Shell() {
  const { t } = useLang();
  const tr = t;
  const [tab, setTab] = useState<Tab>('bench');
  const [job, setJobState] = useState<Job | null>(() => loadJob());
  const [jobOpen, setJobOpen] = useState(false);
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Leaving a job keeps it on this device; say so, so nobody worries their work is lost.
  const leaveJob = () => {
    setJobOpen(false);
    if (!job) return;
    const step = t(STEPS.find((s) => s.id === job.current)?.label || '');
    setToast({
      title: t('Job saved'),
      body: job.savedAt ? t('It is in your History. Tap Resume job to keep going.') : t('Saved on this device. Tap Resume job to pick up at {step}.', { step }),
    });
  };

  const setJob = (j: Job | null) => {
    setJobState(j);
    storeJob(j);
  };

  const startJob = (assetId?: string) => {
    if (job && !job.savedAt && (job.pump || job.report) && !window.confirm(t('Discard the job in progress and start a new one?'))) return;
    setJob(newJob(assetId));
    setJobOpen(true);
    setTab('bench');
  };

  // The job screen covers the whole display; stop the page behind it from scrolling.
  useEffect(() => {
    document.body.style.overflow = jobOpen ? 'hidden' : '';
  }, [jobOpen]);

  const current = TABS.find((t) => t.id === tab)!;

  return (
    <div className="min-h-dvh bg-[#f2f2f7] text-slate-900 md:flex">
      {/* iPad: sidebar */}
      <aside className="hidden md:flex md:flex-col w-60 shrink-0 border-r border-slate-200 bg-white/70 pt-[env(safe-area-inset-top)] sticky top-0 h-dvh">
        <div className="px-5 py-5">
          <p className="text-[20px] font-bold">Fault Finder</p>
          <p className="text-[13px] text-slate-500">{t('Alaris Pump Module 8100')}</p>
        </div>
        <nav className="px-3 space-y-1 flex-1" aria-label="Main">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={`w-full min-h-12 px-3 rounded-xl flex items-center gap-3 text-[16px] font-medium cursor-pointer ${tab === t.id ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700 active:bg-slate-100'}`}
            >
              <t.icon className="w-5 h-5" /> {tr(t.label)}
            </button>
          ))}
        </nav>
        <div className="px-5 pb-3"><LanguageSwitch /></div>
        <p className="px-5 pb-5 text-[12px] text-slate-400">{t('Concept prototype · synthetic data · not for clinical use')}</p>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="md:hidden sticky top-0 z-10 bg-[#f2f2f7]/90 backdrop-blur pt-[env(safe-area-inset-top)]">
          <div className="relative px-4 pt-3 pb-2">
            <p className="text-[12px] text-slate-500">{t('Fault Finder · Alaris 8100 · synthetic data')}</p>
            <h1 className="text-[30px] font-bold leading-tight pr-24">{t(current.title)}</h1>
            <LanguageSwitch className="absolute right-4 bottom-2" />
          </div>
        </header>
        <main className="flex-1 px-4 md:px-8 pt-2 md:pt-8 pb-28 md:pb-10 max-w-4xl w-full">
          <h1 className="hidden md:block text-[30px] font-bold mb-5">{t(current.title)}</h1>
          {tab === 'bench' && <BenchHome activeJob={job} onStart={startJob} onResume={() => setJobOpen(true)} />}
          {tab === 'fleet' && <FleetScreen onStart={startJob} />}
          {tab === 'history' && <HistoryScreen />}
          {tab === 'guide' && <GuideScreen />}
        </main>
      </div>

      {/* iPhone: bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white/90 backdrop-blur border-t border-slate-200 pb-[env(safe-area-inset-bottom)]" aria-label="Main">
        <div className="grid grid-cols-4">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={`min-h-14 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${tab === t.id ? 'text-emerald-700' : 'text-slate-500'}`}
            >
              <t.icon className="w-6 h-6" />
              {tr(t.label)}
            </button>
          ))}
        </div>
      </nav>

      {job && jobOpen && (
        <JobFlow
          job={job}
          setJob={(j) => setJob(j)}
          onExit={leaveJob}
          onFinish={() => {
            setJob(null);
            setJobOpen(false);
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed z-50 inset-x-4 md:inset-x-auto md:right-8 md:w-[380px] bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-8 rounded-2xl bg-slate-900 text-white shadow-2xl p-4 flex gap-3"
          onClick={() => setToast(null)}
        >
          <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <p className="text-[15px] font-semibold">{toast.title}</p>
            <p className="text-[14px] text-slate-300">{toast.body}</p>
          </div>
        </div>
      )}
    </div>
  );
}
