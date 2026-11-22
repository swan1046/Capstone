import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Card, Chip, Row, SectionTitle } from '../ui/kit.tsx';
import { getFleetSummary } from '../services/fleetInsights.ts';
import { Term } from '../ui/Term.tsx';
import { useLang } from '../i18n/LanguageContext.tsx';

type Filter = 'all' | 'escalation' | 'trap';

export function FleetScreen({ onStart }: { onStart: (assetId: string) => void }) {
  const { t, lang } = useLang();
  const f = getFleetSummary();
  const [filter, setFilter] = useState<Filter>('all');
  const list = f.attention.filter((i) => filter === 'all' || (filter === 'escalation' ? i.escalation : i.calibrationTrap));

  const tiles = [
    { id: 'attention', label: t('Need attention'), value: f.attention.length, note: t('of {total} pumps', { total: f.total }), tone: 'text-slate-900' },
    { id: 'escalations', label: lang === 'es' ? <><Term k="rule31" />: revisión del supervisor</> : <><Term k="rule31" /> escalations</>, value: f.escalations, note: t('3+ repairs in 12 months'), tone: 'text-red-600' },
    { id: 'traps', label: t('Repairs that didn’t hold'), value: f.calibrationTraps, note: t('repeat repair needed'), tone: 'text-amber-600' },
    { id: 'pm', label: t('Annual PM due'), value: f.pmDue, note: t('no PM in 11+ months'), tone: 'text-slate-900' },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {tiles.map((t) => (
          <Card key={t.id} className="p-4">
            <p className="text-[13px] text-slate-500 leading-tight">{t.label}</p>
            <p className={`text-[30px] font-bold tabular-nums mt-1 ${t.tone}`}>{t.value}</p>
            <p className="text-[12px] text-slate-500">{t.note}</p>
          </Card>
        ))}
      </div>

      <SectionTitle>{t('Pumps needing attention')}</SectionTitle>
      <div className="inline-flex rounded-xl bg-slate-200/70 p-1 gap-1 mb-3" role="tablist">
        {([['all', 'All'], ['escalation', 'Escalations'], ['trap', 'Repeat repairs']] as Array<[Filter, string]>).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={`min-h-10 px-3.5 rounded-lg text-[14px] font-semibold cursor-pointer ${filter === k ? 'bg-white shadow-sm text-slate-900' : 'text-slate-600'}`}>
            {t(label)}
          </button>
        ))}
      </div>
      <Card>
        {list.map((i) => (
          <Row
            key={i.assetId}
            onClick={() => onStart(i.assetId)}
            title={<span className="font-mono">{i.assetId}</span>}
            subtitle={`${i.facility} · FW ${i.firmware} · ${t('last visit {date}', { date: i.latestWO.date_reported })}${i.latestWO.error_code === 'NONE' ? t(', no code') : ` (${i.latestWO.error_code})`}`}
            right={
              <span className="flex items-center gap-1.5 shrink-0">
                <span className="flex flex-col sm:flex-row items-end gap-1">
                  {i.escalation && <Chip tone="red">{t('{n} in 12 mo', { n: i.repairs12m })}</Chip>}
                  {i.calibrationTrap && <Chip tone="amber">{t('Didn’t hold')}</Chip>}
                </span>
                <ChevronRight className="w-5 h-5 text-slate-400" />
              </span>
            }
          />
        ))}
      </Card>
      <p className="text-[13px] text-slate-500 px-1 mt-3">{t('Tap a pump to start a bench job for it.')} {f.facilities.map((x) => `${x.name.replace('Synthetic ', '')}: ${x.count}`).join(' · ')}</p>
    </div>
  );
}
