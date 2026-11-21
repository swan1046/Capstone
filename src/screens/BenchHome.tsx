import React from 'react';
import { AlertOctagon, Cable, CheckCircle2, ChevronRight, Keyboard, PlayCircle, RotateCcw } from 'lucide-react';
import { Button, Card, Chip, Row, SectionTitle, UsbIllustration } from '../ui/kit.tsx';
import { Job, STEPS } from '../job/jobModel.ts';
import { getFleetSummary } from '../services/fleetInsights.ts';
import { useLang } from '../i18n/LanguageContext.tsx';

export function BenchHome({ activeJob, onStart, onResume }: { activeJob: Job | null; onStart: (assetId?: string) => void; onResume: () => void }) {
  const { t } = useLang();
  const queue = getFleetSummary().attention.slice(0, 6);
  const stepLabel = activeJob ? STEPS.find((s) => s.id === activeJob.current)?.label : '';

  return (
    <div className="space-y-4">
      {activeJob ? (
        <Card className="p-5">
          <p className="text-[13px] font-semibold uppercase tracking-wide text-emerald-700">{t('Job in progress')}</p>
          <p className={`text-[22px] font-bold mt-1 ${activeJob.pump ? 'font-mono' : ''}`}>{activeJob.pump?.assetId || (activeJob.unidentified ? t('Unidentified pump') : t('New bench job'))}</p>
          <p className="text-[15px] text-slate-600">{t('Next: {step}', { step: t(stepLabel || '') })}</p>
          <p className="text-[13px] text-emerald-700 mt-1 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> {t('Saved on this device')}</p>
          <div className="flex flex-col sm:flex-row gap-2 mt-4">
            <Button onClick={onResume} className="sm:flex-1"><PlayCircle className="w-5 h-5" /> {t('Resume job')}</Button>
            <Button variant="secondary" onClick={() => onStart()}><RotateCcw className="w-5 h-5" /> {t('Start over')}</Button>
          </div>
        </Card>
      ) : (
        <Card className="p-5 md:p-6 flex flex-col md:flex-row md:items-center gap-5">
          <div className="md:order-2 flex justify-center md:w-[300px] shrink-0"><UsbIllustration /></div>
          <div className="flex-1">
            <h2 className="text-[22px] font-bold text-slate-900">{t('Start a bench job')}</h2>
            <p className="text-[15px] text-slate-600 mt-1">{t('Plug the pump module into this device with a USB-C cable. Fault Finder reads its ID and fault log, then walks you from diagnosis to PVT.')}</p>
            <div className="flex flex-col sm:flex-row gap-2 mt-4">
              <Button onClick={() => onStart()} className="sm:flex-1"><Cable className="w-5 h-5" /> {t('Connect a pump')}</Button>
            </div>
          </div>
        </Card>
      )}

      <SectionTitle>{t('Waiting on the bench')}</SectionTitle>
      <Card>
        {queue.map((q) => (
          <Row
            key={q.assetId}
            onClick={() => onStart(q.assetId)}
            leading={<span className={`w-2.5 h-2.5 rounded-full shrink-0 ${q.escalation ? 'bg-red-500' : 'bg-amber-400'}`} />}
            title={<span className="font-mono">{q.assetId}</span>}
            subtitle={`${q.facility} · ${t('last visit {date}', { date: q.latestWO.date_reported })}${q.latestWO.error_code === 'NONE' ? t(', no code') : ` (${q.latestWO.error_code})`}`}
            right={
              <span className="flex items-center gap-2">
                {q.escalation ? <Chip tone="red"><AlertOctagon className="w-3.5 h-3.5" /> {t('Rule 3.1')}</Chip> : <Chip tone="amber">{t('Repeat repair')}</Chip>}
                <ChevronRight className="w-5 h-5 text-slate-400" />
              </span>
            }
          />
        ))}
      </Card>
      <p className="text-[13px] text-slate-500 px-1 flex items-center gap-1.5"><Keyboard className="w-4 h-4" /> {t('No cable? Start a job and enter the asset ID by hand.')}</p>
    </div>
  );
}
