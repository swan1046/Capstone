import React, { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Card, Chip, Row, SectionTitle, inputClass } from '../ui/kit.tsx';
import { FAULT_TREES, GENERAL_SAFETY_RULES, GUIDE_SPECS, CALIBRATION_RULE } from '../data/troubleshootingGuide.ts';
import { parts } from '../services/diagnosticEngine.ts';

type Tab = 'limits' | 'faults' | 'rules' | 'parts';

export function GuideScreen() {
  const [tab, setTab] = useState<Tab>('limits');
  const [q, setQ] = useState('');
  const partList = useMemo(() => {
    const s = q.trim().toLowerCase();
    return parts.filter((p) => !s || p.part_number.toLowerCase().includes(s) || p.description.toLowerCase().includes(s) || p.category.toLowerCase().includes(s));
  }, [q]);

  return (
    <div>
      <p className="text-[14px] text-slate-500 mb-3 px-1">Synthetic stand-in for the manufacturer’s service manual. Every value is a placeholder.</p>
      <div className="flex rounded-xl bg-slate-200/70 p-1 gap-1 mb-4 overflow-x-auto" role="tablist">
        {([['limits', 'PVT limits'], ['faults', 'Fault trees'], ['rules', 'Safety rules'], ['parts', 'Parts']] as Array<[Tab, string]>).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`flex-1 min-h-10 px-3 rounded-lg text-[14px] font-semibold whitespace-nowrap cursor-pointer ${tab === k ? 'bg-white shadow-sm text-slate-900' : 'text-slate-600'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'limits' && (
        <Card>{GUIDE_SPECS.map((g) => <Row key={g.test} title={g.test} subtitle={g.spec} />)}</Card>
      )}

      {tab === 'faults' && (
        <div className="space-y-3">
          {FAULT_TREES.map((t) => (
            <details key={t.id} className="group bg-white rounded-2xl border border-slate-200/80">
              <summary className="list-none flex items-center gap-3 px-4 min-h-16 py-3 cursor-pointer">
                <Chip tone="blue">Section {t.id}</Chip>
                <span className="flex-1 text-[15px] font-semibold text-slate-900">{t.title}</span>
                <ChevronRight className="w-5 h-5 text-slate-400 group-open:rotate-90 transition-transform shrink-0" />
              </summary>
              <ol className="px-4 pb-4 space-y-3">
                {t.steps.map((s) => (
                  <li key={s.order} className="flex gap-3 border-t border-slate-100 pt-3">
                    <span className="w-7 h-7 rounded-full bg-slate-100 text-[13px] font-bold flex items-center justify-center shrink-0">{s.order}</span>
                    <div className="text-[14px]">
                      <p className="text-slate-900">{s.action}</p>
                      {s.decisionCriteria && <p className="text-slate-600 mt-1">{s.decisionCriteria}</p>}
                    </div>
                  </li>
                ))}
                {t.postRepairTests.length > 0 && <li className="text-[14px] text-slate-600 border-t border-slate-100 pt-3"><b>After repair:</b> {t.postRepairTests.join('; ')}</li>}
              </ol>
            </details>
          ))}
        </div>
      )}

      {tab === 'rules' && (
        <>
          <Card className="p-4">
            <ol className="list-decimal pl-5 space-y-2.5 text-[15px] text-slate-800">{GENERAL_SAFETY_RULES.map((r) => <li key={r}>{r}</li>)}</ol>
          </Card>
          <SectionTitle>Calibration rule</SectionTitle>
          <Card className="p-4 text-[15px] text-slate-800">{CALIBRATION_RULE}</Card>
        </>
      )}

      {tab === 'parts' && (
        <>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search parts" className={`${inputClass} mb-3`} />
          <Card>
            {partList.map((p) => (
              <Row
                key={p.part_number}
                title={<span><span className="font-mono">{p.part_number}</span> · {p.description}</span>}
                subtitle={`${p.category} · $${p.unit_cost_usd} · ${p.lead_time_days}-day lead time`}
                right={<Chip tone={Number(p.in_stock_qty) > 0 ? 'green' : 'red'}>{p.in_stock_qty} in stock</Chip>}
              />
            ))}
          </Card>
        </>
      )}
    </div>
  );
}
