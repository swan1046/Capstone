import React, { useEffect, useRef, useState } from 'react';
import { Cable, Check, ChevronLeft, Sparkles } from 'lucide-react';
import { Job, STEPS, StepId, reachableSteps, skippedSteps } from './jobModel.ts';
import { CloseStep, ConnectStep, DiagnoseStep, IntakeStep, RepairStep, VerifyStep } from './steps.tsx';
import { ConsultSheet } from './ConsultSheet.tsx';
import { useLang } from '../i18n/LanguageContext.tsx';

export function JobFlow({ job, setJob, onExit, onFinish }: { job: Job; setJob: (j: Job) => void; onExit: () => void; onFinish: () => void }) {
  const { t } = useLang();
  const [consultOpen, setConsultOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Steps often call update() and go() in the same handler, so both build on the
  // latest job held in a ref rather than the value captured at render time.
  const jobRef = useRef(job);
  jobRef.current = job;
  const updateAndTrack = (patch: Partial<Job> | ((latest: Job) => Partial<Job>)) => {
    const p = typeof patch === 'function' ? patch(jobRef.current) : patch;
    jobRef.current = { ...jobRef.current, ...p };
    setJob(jobRef.current);
  };
  const go = (step: StepId) => updateAndTrack({ current: step });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [job.current]);

  const index = STEPS.findIndex((s) => s.id === job.current);
  const reachable = reachableSteps(job);
  const skipped = skippedSteps(job);
  const consultReady = !!job.pump || job.unidentified;
  const props = { job, update: updateAndTrack, go };

  return (
    <div className="fixed inset-0 z-40 bg-[#f2f2f7] flex flex-col">
      {/* Top bar */}
      <header className="bg-white/90 backdrop-blur border-b border-slate-200 pt-[env(safe-area-inset-top)] shrink-0">
        <div className="h-14 px-2 md:px-4 flex items-center gap-2">
          <button onClick={onExit} className="min-h-11 pl-1 pr-3 rounded-lg flex items-center text-emerald-700 text-[16px] font-medium active:bg-emerald-50 cursor-pointer">
            <ChevronLeft className="w-6 h-6" /> {t('Jobs')}
          </button>
          <div className="flex-1 min-w-0 text-center">
            <p className="text-[16px] font-semibold text-slate-900 truncate flex items-center justify-center gap-1.5">
              {job.pump?.method === 'usb' && <Cable className="w-4 h-4 text-emerald-600" aria-label={t('Connected over USB-C')} />}
              {job.pump?.assetId || (job.unidentified ? t('Unidentified pump') : t('New bench job'))}
            </p>
            <p className="text-[12px] text-slate-500 lg:hidden">{t(STEPS[index].label)}</p>
          </div>
          <button
            onClick={() => setConsultOpen(true)}
            disabled={!consultReady}
            className="min-h-11 px-3 rounded-lg flex items-center gap-1.5 text-violet-700 text-[15px] font-medium active:bg-violet-50 disabled:text-slate-300 cursor-pointer disabled:cursor-not-allowed"
          >
            <Sparkles className="w-5 h-5" /> <span className="hidden sm:inline">{t('Consult')}</span>
          </button>
        </div>
        {/* Compact progress (iPhone / iPad portrait) */}
        <div className="flex gap-1 px-4 pb-2.5 lg:hidden" aria-hidden>
          {STEPS.map((s, i) => (
            <span key={s.id} className={`h-1 flex-1 rounded-full ${skipped.includes(s.id) ? 'bg-slate-200' : i <= index ? 'bg-emerald-500' : 'bg-slate-200'}`} />
          ))}
        </div>
      </header>

      <div className="flex-1 min-h-0 flex">
        {/* Step list (iPad landscape and wider) */}
        <nav className="hidden lg:block w-64 shrink-0 border-r border-slate-200 bg-white/60 p-4 overflow-y-auto" aria-label={t('Job steps')}>
          <ol className="space-y-1">
            {STEPS.map((s, i) => {
              const isSkipped = skipped.includes(s.id);
              const can = reachable.has(s.id) && !isSkipped;
              const active = s.id === job.current;
              const done = i < index && !isSkipped;
              return (
                <li key={s.id}>
                  <button
                    disabled={!can}
                    onClick={() => go(s.id)}
                    aria-current={active ? 'step' : undefined}
                    className={`w-full text-left min-h-14 px-3 rounded-xl flex items-center gap-3 cursor-pointer disabled:cursor-default ${active ? 'bg-emerald-50' : can ? 'active:bg-slate-100' : ''}`}
                  >
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 ${active ? 'bg-emerald-600 text-white' : done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                      {done ? <Check className="w-4 h-4" /> : i + 1}
                    </span>
                    <span>
                      <span className={`block text-[15px] font-semibold ${active ? 'text-emerald-800' : can ? 'text-slate-800' : 'text-slate-400'}`}>{t(s.label)}</span>
                      <span className="block text-[12px] text-slate-500">{isSkipped ? t('Skipped (escalated)') : t(s.hint)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="text-[12px] text-slate-400 mt-6 px-3">{t('Concept prototype · synthetic data · not for clinical use')}</p>
        </nav>

        <main ref={scrollRef} className="flex-1 min-w-0 overflow-y-auto flex flex-col">
          {job.current === 'connect' && <ConnectStep {...props} />}
          {job.current === 'intake' && <IntakeStep {...props} />}
          {job.current === 'diagnose' && <DiagnoseStep {...props} />}
          {job.current === 'repair' && <RepairStep {...props} />}
          {job.current === 'verify' && <VerifyStep {...props} />}
          {job.current === 'close' && <CloseStep {...props} onFinish={onFinish} />}
        </main>
      </div>

      <ConsultSheet open={consultOpen} onClose={() => setConsultOpen(false)} pump={job.pump} errorCode={job.errorCode} reportedProblem={job.reportedProblem} />
    </div>
  );
}
