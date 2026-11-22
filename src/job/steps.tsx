import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Cable,
  Loader2,
  PackageSearch,
  RotateCcw,
  Search,
  ShieldCheck,
  Unplug,
  X,
} from 'lucide-react';
import { Banner, Button, Card, Chip, Field, Row, SectionTitle, Sheet, Toggle2, UsbIllustration, inputClass } from '../ui/kit.tsx';
import { Job, Outcome, PVT_CHECKS, STEPS, StepId, isEscalated, isTriage, nextStepLabel, pvtStatus } from './jobModel.ts';
import { InfoTip, Term } from '../ui/Term.tsx';
import { isNativeApp } from '../lib/platform.ts';
import { useLang } from '../i18n/LanguageContext.tsx';

export const NATIVE_SIGN_IN_NOTE = 'Saving to History needs Google sign-in, which is not set up in the iPhone app yet. Use the web version to save jobs.';
import { errorCodes, getPartByNumber, runDiagnosis } from '../services/diagnosticEngine.ts';
import { findPump, pumpFromManualEntry, readPumpOverUsb, searchPumps } from '../services/usbDevice.ts';
import { getFleetSummary } from '../services/fleetInsights.ts';
import { DiagnosticReport, TriageReport, Asset } from '../types/index.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { saveDiagnosticCaseWithSession } from '../services/userDataService.ts';

export interface StepProps {
  job: Job;
  /** Pass a function when the patch depends on the job, so quick taps build on the latest state. */
  update: (patch: Partial<Job> | ((latest: Job) => Partial<Job>)) => void;
  go: (step: StepId) => void;
}

/** Content area plus a sticky action bar pinned to the bottom of the screen. */
export function StepLayout({ step, next: nextOverride, title, lead, note, footer, children }: { step: StepId; next?: string; title: string; lead?: React.ReactNode; note?: React.ReactNode; footer: React.ReactNode; children: React.ReactNode }) {
  const { t } = useLang();
  const n = STEPS.findIndex((s) => s.id === step) + 1;
  const next = nextOverride ?? nextStepLabel(step);
  return (
    <>
      <div className="px-4 md:px-8 pt-5 pb-32 max-w-2xl w-full mx-auto">
        <p className="text-[13px] font-semibold text-emerald-700 mb-1">{t('Step {n} of {total}', { n, total: STEPS.length })}{next ? ` · ${t('Next: {step}', { step: t(next) })}` : ` · ${t('Last step')}`}</p>
        <h1 className="text-[26px] leading-tight font-bold text-slate-900">{title}</h1>
        {lead && <p className="text-[15px] text-slate-600 mt-1.5 mb-5">{lead}</p>}
        {!lead && <div className="mb-5" />}
        <div className="space-y-4">{children}</div>
      </div>
      <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-[#f2f2f7] via-[#f2f2f7] to-[#f2f2f7]/0 pt-6 px-4 md:px-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {note && <p className="max-w-2xl mx-auto mb-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-[14px] leading-snug text-slate-700 shadow-sm">{note}</p>}
        <div className="max-w-2xl mx-auto flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">{footer}</div>
      </div>
    </>
  );
}

const resetDownstream: Partial<Job> = { report: null, stepResults: {}, pvt: {}, pressurePsi: '', weightGrams: '', outcome: undefined, savedAt: undefined };

// ---------------------------------------------------------------- 1. Connect

export function ConnectStep({ job, update, go }: StepProps) {
  const { t, lang } = useLang();
  const [connecting, setConnecting] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const matches = useMemo(() => searchPumps(query), [query]);
  const target = job.targetAssetId ? findPump(job.targetAssetId) : undefined;

  const connect = async (asset: Asset) => {
    setPickerOpen(false);
    setConnecting(true);
    const pump = await readPumpOverUsb(asset);
    setConnecting(false);
    update({ ...resetDownstream, pump, unidentified: false, errorCode: pump.eventLog[0]?.code || 'NONE' });
  };

  const useManual = (asset: Asset) => {
    setQuery('');
    update({ ...resetDownstream, pump: pumpFromManualEntry(asset), unidentified: false, errorCode: 'NONE' });
  };

  if (job.pump) {
    const p = job.pump;
    return (
      <StepLayout
        step="connect"
        title={p.method === 'usb' ? t('Pump connected') : t('Pump identified')}
        lead={p.method === 'usb' ? t('Identity and event log were read from the module over USB-C.') : t('Entered by hand. The device event log is only available over USB-C.')}
        footer={<Button full onClick={() => go('intake')}>{t('Next: Describe the problem')} <ChevronRight className="w-5 h-5" /></Button>}
      >
        <Card>
          <div className="flex items-center gap-3 px-4 pt-4 pb-3">
            <div className={`w-11 h-11 rounded-full flex items-center justify-center ${p.method === 'usb' ? 'bg-emerald-100' : 'bg-slate-100'}`}>
              {p.method === 'usb' ? <Cable className="w-6 h-6 text-emerald-700" /> : <ClipboardList className="w-6 h-6 text-slate-600" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[20px] font-bold font-mono">{p.assetId}</p>
              <p className="text-[13px] text-slate-500">{p.method === 'usb' ? t('USB-C link active (simulated)') : t('Manual entry')}</p>
            </div>
            <Button variant="ghost" onClick={() => update({ ...resetDownstream, pump: null, errorCode: 'NONE' })}>
              <Unplug className="w-4 h-4" /> {p.method === 'usb' ? t('Disconnect') : t('Change')}
            </Button>
          </div>
          <div className="border-t border-slate-100">
            <Row title={t('Serial number')} right={<span className="font-mono text-[14px] text-slate-700">{p.serialNumber}</span>} />
            <Row title={<Term k="firmware" />} right={<span className="font-mono text-[14px] text-slate-700">{p.firmware}</span>} />
            <Row title={t('Facility')} right={<span className="text-[14px] text-slate-700 text-right">{p.facility}</span>} />
            <Row title={<Term k="channel" />} right={<span className="text-[14px] text-slate-700">{p.channel}</span>} />
          </div>
        </Card>
        {p.method === 'usb' && (
          <>
            <SectionTitle>{lang === 'es' ? <><Term k="eventCode">Eventos</Term> recientes del dispositivo</> : <>Recent device <Term k="eventCode">events</Term></>}</SectionTitle>
            <Card>
              {p.eventLog.length === 0 && <Row title={t('No events logged')} subtitle={t('The module has no stored fault events.')} />}
              {p.eventLog.map((e, i) => (
                <Row key={i} title={<span><span className="font-mono">{e.code}</span> · {t(e.name)}</span>} subtitle={e.date} right={i === 0 ? <Chip tone="amber">{t('Latest')}</Chip> : undefined} />
              ))}
            </Card>
          </>
        )}
      </StepLayout>
    );
  }

  return (
    <StepLayout
      step="connect"
      title={t('Connect the pump')}
      lead={target ? t('Plug {pump} into this iPhone or iPad with a USB-C cable.', { pump: target.asset_id }) : t('Plug the pump module into this iPhone or iPad with a USB-C cable.')}
      footer={
        <Button full disabled={connecting} onClick={() => (target ? connect(target) : setPickerOpen(true))}>
          {connecting ? <><Loader2 className="w-5 h-5 animate-spin" /> {t('Reading pump over USB-C…')}</> : <><Cable className="w-5 h-5" /> {t('Connect pump')}</>}
        </Button>
      }
    >
      <Card className="p-5 flex flex-col items-center text-center gap-3">
        <UsbIllustration connected={connecting} />
        <p className="text-[14px] text-slate-600 max-w-sm">
          {t('Fault Finder reads the asset ID, firmware and recent fault events from the module, so nothing has to be typed.')}
        </p>
        <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 text-[12px] font-semibold text-slate-700">{t('Prototype: the USB-C link is simulated with synthetic pumps')}</span>
      </Card>

      <SectionTitle>{t('No cable?')}</SectionTitle>
      <Card className="p-4 space-y-3">
        <Field label={lang === 'es' ? <>Escriba el <Term k="assetId">ID de activo</Term> o el número de serie</> : <>Enter the <Term k="assetId">asset ID</Term> or serial number</>}>
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-3.5" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('e.g. PM-1037')} autoCapitalize="characters" className={`${inputClass} pl-10 font-mono`} />
          </div>
        </Field>
        {query.trim() && (
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            {matches.length === 0 && <Row title={t('No pump with that ID in the registry')} />}
            {matches.map((a) => (
              <Row key={a.asset_id} onClick={() => useManual(a)} title={<span className="font-mono">{a.asset_id}</span>} subtitle={`${a.serial_number} · ${a.facility}`} right={<ChevronRight className="w-5 h-5 text-slate-400" />} />
            ))}
          </div>
        )}
        <button onClick={() => { update({ ...resetDownstream, pump: null, unidentified: true, errorCode: 'NONE' }); go('intake'); }} className="text-[14px] text-slate-500 underline underline-offset-2 min-h-11 cursor-pointer">
          {t('The pump has no readable ID — continue without one')}
        </button>
      </Card>

      <Sheet open={pickerOpen} title={t('Simulated USB-C link')} onClose={() => setPickerOpen(false)}>
        <div className="overflow-y-auto p-4 space-y-3">
          <p className="text-[14px] text-slate-600">{t('In the real app the pump identifies itself. For this prototype, choose which synthetic pump is on the bench.')}</p>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Search asset ID')} className={`${inputClass} font-mono`} />
          <Card>
            {(query.trim() ? matches : getFleetSummary().attention.slice(0, 8).map((i) => findPump(i.assetId)!).filter(Boolean)).map((a) => (
              <Row key={a.asset_id} onClick={() => connect(a)} title={<span className="font-mono">{a.asset_id}</span>} subtitle={a.facility} right={<ChevronRight className="w-5 h-5 text-slate-400" />} />
            ))}
          </Card>
        </div>
      </Sheet>
    </StepLayout>
  );
}

// ---------------------------------------------------------------- 2. Intake

const QUICK_REPORTS = ['Check IV set alarm, no restriction', 'Pump not working, pulled from room', 'Door will not latch', 'Air-in-line alarm with a primed set'];

export function IntakeStep({ job, update, go }: StepProps) {
  const { t, lang } = useLang();
  const latest = job.pump?.eventLog[0];
  const run = () => {
    const report = runDiagnosis({
      model: '8100',
      firmware: job.pump?.firmware || 'not provided',
      errorCode: job.errorCode || 'NONE',
      reportedProblem: job.reportedProblem.trim() || 'not provided',
      assetId: job.pump?.assetId || 'not provided',
      facility: job.pump?.facility,
      technicianNotes: job.benchNotes,
    });
    update({ ...resetDownstream, report });
    go('diagnose');
  };

  return (
    <StepLayout
      step="intake"
      title={t('Describe the problem')}
      lead={t('Record what the clinical floor reported before you open the pump.')}
      footer={<Button full onClick={run}>{t('Next: Diagnose this pump')} <ChevronRight className="w-5 h-5" /></Button>}
    >
      {job.unidentified && (
        <Banner tone="amber" icon={AlertTriangle} title={t('No asset ID')}>
          {lang === 'es' ? (
            <>No se puede revisar el historial de reparaciones, así que no se puede detectar si la <Term k="rule31" /> exige revisión del supervisor por reparación repetida. Identifique la bomba si es posible.</>
          ) : (
            <>Repair history can’t be checked, so a <Term k="rule31" /> repeat-repair escalation can’t be detected. Identify the pump if at all possible.</>
          )}
        </Banner>
      )}
      <Card className="p-4 space-y-5">
        <Field label={lang === 'es' ? <><Term k="eventCode" /> en la bomba</> : <><Term k="eventCode" /> on the pump</>} hint={latest ? <>{t('Latest on device:')} <b className="font-mono">{latest.code}</b></> : undefined}>
          <select value={job.errorCode} onChange={(e) => update({ errorCode: e.target.value })} className={inputClass}>
            <option value="NONE">{t('No code shown')}</option>
            {errorCodes.filter((c) => c.error_code !== 'NONE').map((c) => (
              <option key={c.error_code} value={c.error_code}>{c.error_code} · {t(c.name)}</option>
            ))}
          </select>
        </Field>
        <Field label={t('Problem reported by the clinical floor')}>
          <textarea value={job.reportedProblem} onChange={(e) => update({ reportedProblem: e.target.value })} rows={3} maxLength={500} placeholder={t('What the nurse wrote on the tag')} className={`${inputClass} py-3`} />
        </Field>
        <div className="flex flex-wrap gap-2 -mt-2">
          {QUICK_REPORTS.map((q) => (
            <button key={q} onClick={() => update({ reportedProblem: q })} className="min-h-10 px-3 rounded-full bg-slate-100 text-[13px] text-slate-700 active:bg-slate-200 cursor-pointer">{t(q)}</button>
          ))}
        </div>
        <Field label={t('Your bench observations')} hint={t('Optional')}>
          <textarea value={job.benchNotes} onChange={(e) => update({ benchNotes: e.target.value })} rows={2} maxLength={500} placeholder={t('e.g. bezel cracked near latch')} className={`${inputClass} py-3`} />
        </Field>
      </Card>
    </StepLayout>
  );
}

// ---------------------------------------------------------------- 3. Diagnose

function TriageResult({ r, go }: { r: TriageReport; go: StepProps['go'] }) {
  const { t, lang } = useLang();
  return (
    <StepLayout step="diagnose" next="Describe problem (re-run)" title={t('Need more information')} lead={t('The report is too vague to rank causes safely.')} note={t('Do the checks below, then add what you found to the problem description.')} footer={<Button full onClick={() => go('intake')}><RotateCcw className="w-5 h-5" /> {t('Back: Update the problem and re-run')}</Button>}>
      <Banner tone="amber" icon={AlertTriangle} title={lang === 'es' ? <><Term k="triage">Modo de triaje</Term>: todavía no se sugiere ninguna causa ni pieza</> : <><Term k="triage">Triage mode</Term>: no cause or part is suggested yet</>}>{t(r.nextStepInstruction)}</Banner>
      <SectionTitle>{t('Quick checks first')}</SectionTitle>
      <Card>
        {r.intakeChecklist.map((c) => (
          <Row key={c.step} leading={<span className="w-7 h-7 rounded-full bg-slate-100 text-[13px] font-bold flex items-center justify-center shrink-0">{c.step}</span>} title={t(c.title)} subtitle={t(c.instruction)} right={<Chip>{t(c.timeEstimate)}</Chip>} />
        ))}
      </Card>
      {r.clinicalQuestions.length > 0 && (
        <>
          <SectionTitle>{t('Ask the clinical unit')}</SectionTitle>
          <Card className="p-4">
            <ul className="list-disc pl-5 space-y-1.5 text-[15px] text-slate-800">{r.clinicalQuestions.map((q) => <li key={q}>{t(q)}</li>)}</ul>
          </Card>
        </>
      )}
      {r.commonCausesWhenNone.length > 0 && (
        <>
          <SectionTitle>{t('Most common causes with no code')}</SectionTitle>
          <Card>
            {r.commonCausesWhenNone.slice(0, 4).map((c) => <Row key={c.root_cause} title={t(c.root_cause)} subtitle={t(c.quickCheck)} right={<Chip>{c.percent}%</Chip>} />)}
          </Card>
        </>
      )}
    </StepLayout>
  );
}

function EscalationResult({ r, update, go }: { r: DiagnosticReport } & Pick<StepProps, 'update' | 'go'>) {
  const { t, lang } = useLang();
  const e = r.escalation;
  return (
    <StepLayout
      step="diagnose"
      next="Close out"
      title={t('Stop: escalate this pump')}
      lead={t('Routine repair is suspended for this module. Repair and Verify are skipped.')}
      note={lang === 'es' ? <>Siguiente: <Term k="tagOut">ponga la bomba fuera de servicio</Term> y cierre el trabajo.</> : <>Next: <Term k="tagOut">tag the pump out</Term> and close the job for supervisor review.</>}
      footer={<Button variant="danger" full onClick={() => { update({ outcome: 'escalated' }); go('close'); }}>{t('Tag out and escalate')} <ChevronRight className="w-5 h-5" /></Button>}
    >
      <Banner tone="red" icon={AlertOctagon} title={<><Term k="rule31" /> · {t('{n} {subsystem} repairs in 12 months', { n: e.repair_count_12m, subsystem: t(e.subsystem) })}</>}>
        {t('Repeated repairs on the same subsystem point to a shared root cause. Do not recalibrate or replace parts. A supervisor must sign off.')}
      </Banner>
      <SectionTitle>{t('Repairs counted')} <span className="whitespace-nowrap">(<Term k="workOrder">{t('work orders')}</Term>)</span></SectionTitle>
      <Card>
        {e.repairs.map((w) => (
          <Row key={w.work_order_id} title={<span><span className="font-mono">{w.work_order_id}</span> · {t(w.failed_component)}</span>} subtitle={`${w.date_reported} · ${w.error_code} · ${t(w.repair_action || w.root_cause)}`} />
        ))}
      </Card>
      <SectionTitle>{t('What to do')}</SectionTitle>
      <Card className="p-4">
        <ol className="list-decimal pl-5 space-y-2 text-[15px] text-slate-800">{r.topCauseActionPlan.repair_steps.slice(1).map((s) => <li key={s}>{t(s)}</li>)}</ol>
      </Card>
    </StepLayout>
  );
}

export function DiagnoseStep({ job, update, go }: StepProps) {
  const { t, lang } = useLang();
  const r = job.report;
  if (!r) return null;
  if (isTriage(r)) return <TriageResult r={r} go={go} />;
  const d = r as DiagnosticReport;
  if (isEscalated(d)) return <EscalationResult r={d} update={update} go={go} />;

  const rankings = (d.assetAdjustedRankings?.length ? d.assetAdjustedRankings : d.rankings).slice(0, 4);
  const [top, ...rest] = rankings;
  return (
    <StepLayout step="diagnose" title={t('Likely causes')} lead={t('Ranked from this pump’s history and the fleet’s repair records.')} footer={<Button full onClick={() => go('repair')}>{t('Next: Start repair checks')} <ChevronRight className="w-5 h-5" /></Button>}>
      {lang === 'es' ? (
        <Banner tone="amber" icon={ShieldCheck} title={<>Mantenga esta bomba <Term k="tagOut">fuera de servicio</Term></>}>Permanece fuera de servicio hasta terminar la reparación y aprobar cada prueba de <Term k="pvt" />.</Banner>
      ) : (
        <Banner tone="amber" icon={ShieldCheck} title={<>Keep this pump <Term k="tagOut">tagged out</Term></>}>It stays out of service until the repair is done and every <Term k="pvt" /> check passes.</Banner>
      )}
      {d.intakeConflict?.hasConflict && <Banner tone="amber" icon={AlertTriangle} title={t('The code and the report don’t match')}>{t(d.intakeConflict.message)}</Banner>}

      {top && (
        <Card className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold text-emerald-700 uppercase tracking-wide">{lang === 'es' ? <><Term k="rootCause">Causa</Term> más probable</> : <>Most likely <Term k="rootCause">cause</Term></>}</p>
              <p className="text-[19px] font-bold text-slate-900 leading-snug mt-0.5">{t(top.root_cause)}</p>
              <p className="text-[14px] text-slate-600 mt-0.5"><Term k="failedComponent" />: {t(top.failed_component)}</p>
            </div>
            <span className="text-[28px] font-bold text-slate-900 tabular-nums">{top.likelihood_percent}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${top.likelihood_percent}%` }} /></div>
          <div className="flex flex-wrap gap-2">
            <Chip>{lang === 'es' ? <>{top.count} <Term k="workOrder">órdenes de trabajo</Term> coincidentes</> : <>{top.count} matching <Term k="workOrder">work orders</Term></>}</Chip>
            {d.matchingFaultTree && <Chip tone="blue"><BookOpen className="w-3.5 h-3.5" /> {t('Guide section {id}', { id: d.matchingFaultTree.id })}</Chip>}
          </div>
          {top.adjustment_rationale && <p className="text-[14px] text-slate-600">{t(top.adjustment_rationale)}</p>}
        </Card>
      )}
      {rest.length > 0 && (
        <Card>
          {rest.map((c) => <Row key={c.root_cause} title={t(c.root_cause)} subtitle={`${t(c.failed_component)} · ${t('{n} work orders', { n: c.count })}`} right={<span className="text-[15px] font-semibold tabular-nums text-slate-700">{c.likelihood_percent}%</span>} />)}
        </Card>
      )}

      {d.potentialSavings?.message && <Banner tone="green" icon={CheckCircle2} title={t('Try this before ordering parts')}>{t(d.potentialSavings.message)}</Banner>}

      {d.misdiagnosisTraps.length > 0 && (
        <details className="group bg-white rounded-2xl border border-slate-200/80">
          <summary className="list-none flex items-center justify-between px-4 min-h-14 cursor-pointer">
            <span className="text-[15px] font-semibold text-slate-900 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-amber-500" /> {lang === 'es' ? <><Term k="trap">Trampas conocidas</Term> para esta falla</> : <><Term k="trap">Known traps</Term> for this fault</>} ({d.misdiagnosisTraps.length})</span>
            <ChevronRight className="w-5 h-5 text-slate-400 group-open:rotate-90 transition-transform" />
          </summary>
          <div className="px-4 pb-4 space-y-3">
            {d.misdiagnosisTraps.map((trap) => (
              <div key={trap.trap_name} className="border-t border-slate-100 pt-3">
                <p className="text-[15px] font-semibold text-slate-900">{t(trap.trap_name)}</p>
                <p className="text-[14px] text-slate-600 mt-1">{t(trap.prevention_rule)}</p>
              </div>
            ))}
          </div>
        </details>
      )}
    </StepLayout>
  );
}

// ---------------------------------------------------------------- 4. Repair

const COST_LABEL: Record<string, { text: string; tone: 'green' | 'blue' | 'amber' }> = {
  free: { text: 'No cost', tone: 'green' },
  low: { text: 'Low cost', tone: 'green' },
  calibration: { text: 'Calibration', tone: 'blue' },
  hardware: { text: 'Part needed', tone: 'amber' },
};

export function RepairStep({ job, update, go }: StepProps) {
  const { t } = useLang();
  const d = job.report as DiagnosticReport;
  const steps = d.diagnosticSteps;
  const fixedAt = steps.find((s) => job.stepResults[s.step_number] === 'fixed')?.step_number;
  const current = fixedAt ? undefined : steps.find((s) => !job.stepResults[s.step_number]);
  const allFailed = !fixedAt && !current;
  const part = d.topCauseActionPlan.parts[0] || d.topCauseActionPlan.nextPartIfFails;
  const partInfo = part ? getPartByNumber(part.part_number) : undefined;

  const setResult = (n: number, v?: 'fixed' | 'not_fixed') => {
    const next: Job['stepResults'] = {};
    for (const s of steps) {
      if (s.step_number < n && job.stepResults[s.step_number]) next[s.step_number] = job.stepResults[s.step_number];
    }
    if (v) next[n] = v;
    update({ stepResults: next, pvt: {}, pressurePsi: '', weightGrams: '', outcome: undefined, savedAt: undefined });
  };

  return (
    <StepLayout
      step="repair"
      title={t('Repair checks')}
      lead={t('Work top to bottom. Checks start with the cheapest and least invasive.')}
      note={allFailed ? undefined : fixedAt ? undefined : t('To continue, tap “Fixed it” on the check that cleared the fault. If none do, mark each one “Still failing”.')}
      footer={
        allFailed ? (
          <Button variant="danger" full onClick={() => { update({ outcome: 'tagged_out' }); go('close'); }}>{t('Keep tagged out and close job')}</Button>
        ) : (
          <Button full disabled={!fixedAt} onClick={() => go('verify')}>{t('Next: Verify the repair (PVT)')} <ChevronRight className="w-5 h-5" /></Button>
        )
      }
    >
      {allFailed && <Banner tone="red" icon={AlertOctagon} title={t('No check fixed the fault')}>{t('Keep the pump tagged out and refer it for supervisor review or depot repair.')}</Banner>}
      {steps.map((s) => {
        const result = job.stepResults[s.step_number];
        const isCurrent = current?.step_number === s.step_number;
        const notNeeded = !!fixedAt && s.step_number > fixedAt;
        const cost = COST_LABEL[s.cost_tier];
        return (
          <Card key={s.step_number} className={`p-4 ${isCurrent ? 'ring-2 ring-emerald-500 border-transparent' : ''} ${notNeeded ? 'opacity-50' : ''}`}>
            <div className="flex items-start gap-3">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[14px] font-bold ${result === 'fixed' ? 'bg-emerald-600 text-white' : result === 'not_fixed' ? 'bg-slate-200 text-slate-600' : isCurrent ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                {result === 'fixed' ? <Check className="w-4 h-4" /> : result === 'not_fixed' ? <X className="w-4 h-4" /> : s.step_number}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[16px] font-semibold text-slate-900">{t(s.title)}</p>
                  {cost && <Chip tone={cost.tone}>{t(cost.text)}</Chip>}
                  {result === 'fixed' && <Chip tone="green">{t('Fixed it')}</Chip>}
                  {result === 'not_fixed' && <Chip>{t('Still failing')}</Chip>}
                  {notNeeded && <Chip>{t('Not needed')}</Chip>}
                </div>
                {(isCurrent || !result) && !notNeeded && (
                  <>
                    <p className="text-[15px] text-slate-700 mt-2 leading-relaxed">{t(s.instruction)}</p>
                    {s.threshold_spec && <p className="text-[14px] mt-2"><span className="font-semibold">{t('Spec:')} </span>{t(s.threshold_spec)}</p>}
                    {s.type === 'replace' && part && (
                      <div className="mt-3 rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center gap-3">
                        <PackageSearch className="w-5 h-5 text-slate-500 shrink-0" />
                        <div className="text-[14px]">
                          <p className="font-semibold"><span className="font-mono">{part.part_number}</span> · {t(part.description)}</p>
                          <p className="text-slate-600">{partInfo ? `${t('{n} in stock', { n: partInfo.in_stock_qty })} · ${t('{n}-day lead time', { n: partInfo.lead_time_days })} · $${partInfo.unit_cost_usd}` : t('Stock unknown')}</p>
                        </div>
                      </div>
                    )}
                  </>
                )}
                {isCurrent && (
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <Button variant="secondary" onClick={() => setResult(s.step_number, 'not_fixed')}>{t('Still failing')}</Button>
                    <Button onClick={() => setResult(s.step_number, 'fixed')}>{t('Fixed it')}</Button>
                  </div>
                )}
                {result && (
                  <button onClick={() => setResult(s.step_number)} className="text-[14px] text-emerald-700 font-medium mt-2 min-h-10 cursor-pointer">{t('Change answer')}</button>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </StepLayout>
  );
}

// ---------------------------------------------------------------- 5. Verify

export function VerifyStep({ job, update, go }: StepProps) {
  const { t, lang } = useLang();
  const st = pvtStatus(job);
  const finish = (outcome: Outcome) => { update({ outcome }); go('close'); };

  const setNumeric = (key: string, field: 'pressurePsi' | 'weightGrams', raw: string, min: number, max: number) => {
    const v = parseFloat(raw);
    update((latest) => {
      const pvt = { ...latest.pvt };
      if (raw.trim() === '' || isNaN(v)) delete pvt[key];
      else pvt[key] = v >= min && v <= max ? 'pass' : 'fail';
      return { [field]: raw, pvt, outcome: undefined, savedAt: undefined } as Partial<Job>;
    });
  };

  return (
    <StepLayout
      step="verify"
      title={t('Verify the repair (PVT)')}
      lead={lang === 'es' ? <>Haga cada prueba de <Term k="pvt">verificación de rendimiento</Term>. La bomba sigue <Term k="tagOut">fuera de servicio</Term> hasta que se aprueben todas las pruebas.</> : <>Run each <Term k="pvt">performance verification</Term> test. The pump stays <Term k="tagOut">tagged out</Term> until every check passes.</>}
      note={!st.failed && !st.allPassed ? t('Record a result for all {n} checks to continue.', { n: st.total }) : undefined}
      footer={
        st.failed ? (
          <>
            <Button variant="secondary" onClick={() => go('repair')}>{t('Back to repair')}</Button>
            <Button variant="danger" onClick={() => finish('tagged_out')}>{t('Keep tagged out')}</Button>
          </>
        ) : (
          <Button full disabled={!st.allPassed} onClick={() => finish('returned')}>
            {st.allPassed ? <>{t('Return to service')} <ChevronRight className="w-5 h-5" /></> : t('{done} of {total} checks recorded', { done: st.done, total: st.total })}
          </Button>
        )
      }
    >
      <Card>
        {PVT_CHECKS.map((c) => {
          const res = job.pvt[c.key];
          return (
            <div key={c.key} className="px-4 py-3.5 border-b border-slate-100 last:border-0">
              {/* Wraps the Pass/Fail toggle under the label on narrow phones, so long (Spanish) test names keep their width */}
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                <div className="min-w-0 flex-1 basis-32">
                  <p className="text-[15px] font-semibold text-slate-900">{t(c.label)}{c.term && <> <InfoTip k={c.term} /></>}</p>
                  <p className="text-[13px] text-slate-500">{t(c.spec)}</p>
                </div>
                {!c.numeric && (
                  <Toggle2 value={res} onChange={(v) => update((latest) => ({ pvt: { ...latest.pvt, [c.key]: v }, outcome: undefined, savedAt: undefined }))} options={[{ value: 'pass', label: t('Pass'), tone: 'green' }, { value: 'fail', label: t('Fail'), tone: 'red' }]} />
                )}
              </div>
              {c.numeric && (
                <div className="flex flex-wrap items-center gap-3 mt-2.5">
                  <div className="relative w-40">
                    <input
                      inputMode="decimal"
                      value={job[c.numeric.field]}
                      onChange={(e) => setNumeric(c.key, c.numeric!.field, e.target.value, c.numeric!.min, c.numeric!.max)}
                      placeholder={t('Reading')}
                      aria-label={t('{check} reading in {unit}', { check: t(c.label), unit: c.numeric.unit })}
                      className={`${inputClass} pr-12 font-mono`}
                    />
                    <span className="absolute right-3.5 top-3.5 text-[14px] text-slate-500">{c.numeric.unit}</span>
                  </div>
                  {res === 'pass' && <Chip tone="green"><Check className="w-3.5 h-3.5" /> {t('In limits')}</Chip>}
                  {res === 'fail' && <Chip tone="red"><X className="w-3.5 h-3.5" /> {t('Out of limits')} ({c.numeric.min}–{c.numeric.max})</Chip>}
                </div>
              )}
            </div>
          );
        })}
      </Card>
      {st.failed && <Banner tone="red" icon={AlertOctagon} title={t('PVT failed')}>{t('Do not return this pump to service. Go back to repair, or keep it tagged out and close the job.')}</Banner>}
      {st.allPassed && <Banner tone="green" icon={CheckCircle2} title={t('All checks passed')}>{t('The pump can return to service.')}</Banner>}
    </StepLayout>
  );
}

// ---------------------------------------------------------------- 6. Close

const OUTCOME_COPY: Record<Outcome, { title: string; body: string; tone: 'green' | 'red' }> = {
  returned: { title: 'Returned to service', body: 'Repair verified. Remove the tag-out and return the pump to rotation.', tone: 'green' },
  tagged_out: { title: 'Kept tagged out', body: 'The fault is not resolved. The pump must not return to patient use.', tone: 'red' },
  escalated: { title: 'Escalated under Rule 3.1', body: 'Tag the pump out and hand it to the Clinical Engineering Supervisor for sign-off.', tone: 'red' },
};

export function CloseStep({ job, update, onFinish }: StepProps & { onFinish: () => void }) {
  const { user, userProfile, signIn } = useAuth();
  const { t } = useLang();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const outcome = job.outcome || 'tagged_out';
  const copy = OUTCOME_COPY[outcome];
  const d = job.report && !isTriage(job.report) ? (job.report as DiagnosticReport) : null;
  const topCause = d ? (d.assetAdjustedRankings?.[0] || d.rankings[0])?.root_cause || '' : '';
  const checks = d ? d.diagnosticSteps.filter((s) => job.stepResults[s.step_number]) : [];
  const st = pvtStatus(job);
  // The saved record stays in English so History reads the same whichever language saved it.
  const assetLabel = job.pump?.assetId || 'Unidentified module';

  const save = async () => {
    if (!user) return signIn().catch(() => setError(t('Sign-in was cancelled.')));
    setSaving(true);
    setError('');
    try {
      const cleared = [
        ...checks.map((s) => `Check ${s.step_number}: ${s.title} (${job.stepResults[s.step_number] === 'fixed' ? 'fixed' : 'still failing'})`),
        ...PVT_CHECKS.filter((c) => job.pvt[c.key]).map((c) => `PVT ${c.label}: ${job.pvt[c.key]}`),
      ].slice(0, 20);
      const summary = `${copy.title}. Connected via ${job.pump?.method === 'usb' ? 'USB-C' : job.pump ? 'manual entry' : 'no ID'}. PVT ${st.done}/${st.total} recorded${st.failed ? ', failed' : st.allPassed ? ', all passed' : ''}.`;
      await saveDiagnosticCaseWithSession(
        user.uid,
        {
          assetId: assetLabel,
          serialNumber: job.pump?.serialNumber || '',
          firmware: job.pump?.firmware || '',
          errorCode: job.errorCode,
          reportedProblem: job.reportedProblem,
          technicianNotes: job.benchNotes,
          topCause: topCause.slice(0, 250),
          isEscalation: outcome === 'escalated',
          clearedTests: cleared,
        },
        {
          date: new Date().toISOString(),
          jobTitle: userProfile?.displayName ? `${userProfile.displayName} (BMET)`.slice(0, 128) : 'Biomedical Equipment Technician',
          questionsGenerated: job.report && isTriage(job.report) ? job.report.clinicalQuestions : [],
          questionsSummary: summary,
          assetId: assetLabel,
          errorCode: job.errorCode,
          reportedProblem: job.reportedProblem,
          topCause: topCause.slice(0, 250),
          notes: summary + (job.benchNotes ? ` Bench notes: ${job.benchNotes}` : ''),
        }
      );
      update({ savedAt: new Date().toISOString() });
    } catch {
      setError(t('Could not save. Check your connection and try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <StepLayout step="close" title={t('Close out')} footer={<Button full variant={job.savedAt ? 'primary' : 'secondary'} onClick={onFinish}>{job.savedAt ? t('Start next job') : t('Finish without saving')}</Button>}>
      <Banner tone={copy.tone} icon={copy.tone === 'green' ? CheckCircle2 : AlertOctagon} title={t(copy.title)}>{t(copy.body)}</Banner>
      <Card>
        <Row title={t('Pump')} right={<span className="font-mono text-[14px]">{t(assetLabel)}</span>} />
        <Row title={t('Event code')} right={<span className="font-mono text-[14px]">{job.errorCode}</span>} />
        <Row title={t('Reported')} subtitle={job.reportedProblem || t('Not provided')} />
        {topCause && <Row title={t('Most likely cause')} subtitle={t(topCause)} />}
        {checks.length > 0 && <Row title={t('Checks done')} right={<span className="text-[14px]">{checks.length}</span>} />}
        {outcome !== 'escalated' && <Row title={<Term k="pvt" />} right={<span className="text-[14px]">{st.allPassed ? t('All passed') : st.failed ? t('Failed') : t('{done} of {total}', { done: st.done, total: st.total })}</span>} />}
      </Card>
      <Card className="p-4 space-y-3">
        {job.savedAt ? (
          <p className="flex items-center gap-2 text-[15px] font-semibold text-emerald-700"><CheckCircle2 className="w-5 h-5" /> {t('Saved to your History')}</p>
        ) : !user && isNativeApp ? (
          <p className="text-[15px] text-slate-600">{t(NATIVE_SIGN_IN_NOTE)}</p>
        ) : (
          <>
            <p className="text-[15px] text-slate-700">{user ? t('Save this job to your History so it follows you across devices.') : t('Sign in to save this job to your History.')}</p>
            <Button full disabled={saving} onClick={save}>{saving ? <Loader2 className="w-5 h-5 animate-spin" /> : null}{user ? t('Save to History') : t('Sign in with Google')}</Button>
            {error && <p className="text-[14px] text-red-700">{error}</p>}
          </>
        )}
      </Card>
    </StepLayout>
  );
}
