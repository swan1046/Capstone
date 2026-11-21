import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { Sheet } from '../ui/kit.tsx';
import ConsultMarkdown from '../components/ConsultMarkdown.tsx';
import { repairs } from '../services/diagnosticEngine.ts';
import pvtRecordsData from '../data/pvtRecords.json';
import { PvtRecord } from '../types/index.ts';
import { ConnectedPump } from '../services/usbDevice.ts';
import { apiUrl, isNativeApp } from '../lib/platform.ts';
import { useLang } from '../i18n/LanguageContext.tsx';

const pvtRecords = pvtRecordsData as unknown as PvtRecord[];

interface Message {
  id: number;
  sender: 'user' | 'assistant';
  content: string;
  isError?: boolean; // shown, but never sent back to Gemini as history
}

const SUGGESTIONS = ['What is the patient-side occlusion limit?', 'When does Rule 3.1 escalation apply?', 'Summarize this pump’s repair history'];

export function ConsultSheet({
  open,
  onClose,
  pump,
  errorCode,
  reportedProblem,
}: {
  open: boolean;
  onClose: () => void;
  pump: ConnectedPump | null;
  errorCode: string;
  reportedProblem: string;
}) {
  const { t, lang } = useLang();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const session = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const assetId = pump?.assetId || '';

  // A new pump gets a new conversation, and late replies about the old one are dropped.
  useEffect(() => {
    session.current += 1;
    setMessages([]);
    setLoading(false);
  }, [assetId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const add = (m: Omit<Message, 'id'>) => setMessages((prev) => [...prev, { ...m, id: Date.now() + Math.random() }]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || loading) return;
    const mySession = session.current;
    const history = messages.filter((m) => !m.isError).slice(-6).map((m) => ({ role: m.sender === 'user' ? 'user' : 'model', text: m.content }));
    add({ sender: 'user', content: q });
    setInput('');
    setLoading(true);
    const failNote = t('No AI answer was generated. The diagnosis and checks in this job are unaffected; use the Guide tab for limits and procedures.');
    try {
      const res = await fetch(apiUrl('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: q,
          history,
          language: lang, // Consult replies in the language the app is showing
          assetId: assetId || 'not provided',
          serialNumber: pump?.serialNumber || 'not provided',
          firmware: pump?.firmware || 'not provided',
          errorCode: errorCode || 'NONE',
          reportedProblem: reportedProblem || 'not provided',
          assetWorkOrders: assetId ? repairs.filter((r) => r.asset_id === assetId) : [],
          pvtRecords: pump ? pvtRecords.filter((p) => p['Serial No.'] === pump.serialNumber) : [],
        }),
      });
      if (mySession !== session.current) return;
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.reply === 'string' && data.reply.trim()) add({ sender: 'assistant', content: data.reply });
      else add({ sender: 'assistant', isError: true, content: `${t('Consult is unavailable')}${data.error ? `: ${t(data.error)}` : ''}. ${failNote}` });
    } catch {
      if (mySession !== session.current) return;
      add({ sender: 'assistant', isError: true, content: `${t('Consult could not reach the server.')}${isNativeApp ? ` ${t('Check that the Fault Finder server is running on your Mac and that this iPhone is on the same Wi-Fi.')}` : ''} ${failNote}` });
    } finally {
      if (mySession === session.current) setLoading(false);
    }
  };

  return (
    <Sheet open={open} title={t('Ask Consult')} onClose={onClose}>
      <div className="px-4 py-2.5 bg-violet-50 border-b border-violet-100 text-[13px] text-violet-900 flex gap-2">
        <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{t('AI explanation only. It cannot change the ranked causes or the safety rules.')}{assetId && <> {t('Context:')} <b>{assetId}</b>, {errorCode}.</>}</span>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-[14px] text-slate-500">{t('Ask about limits, procedures or this pump’s history. Try:')}</p>
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => send(t(s))} className="block w-full text-left min-h-11 px-3.5 py-2.5 rounded-xl bg-slate-100 text-[14px] text-slate-800 active:bg-slate-200 cursor-pointer">
                {t(s)}
              </button>
            ))}
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.sender === 'user' ? 'flex justify-end' : ''}>
            <div
              className={
                m.sender === 'user'
                  ? 'max-w-[85%] rounded-2xl rounded-br-md bg-emerald-600 text-white px-3.5 py-2.5 text-[15px] whitespace-pre-line'
                  : m.isError
                  ? 'rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 px-3.5 py-2.5 text-[14px]'
                  : 'rounded-2xl rounded-bl-md bg-slate-100 text-slate-800 px-3.5 py-2.5 text-[14px] leading-relaxed [&_strong]:text-slate-900'
              }
            >
              {m.sender === 'assistant' && !m.isError ? <ConsultMarkdown text={m.content} /> : m.content}
            </div>
          </div>
        ))}
        {loading && <div className="text-[14px] text-slate-500 px-1">{t('Consult is reviewing the service guide and this pump’s history…')}</div>}
        <div ref={endRef} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="border-t border-slate-200 p-3 flex gap-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('Ask a question')}
          maxLength={2000}
          className="flex-1 min-h-12 rounded-full border border-slate-300 px-4 text-[16px] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        <button type="submit" disabled={!input.trim() || loading} aria-label={t('Send')} className="w-12 h-12 rounded-full bg-emerald-600 disabled:bg-slate-300 text-white flex items-center justify-center cursor-pointer">
          <Send className="w-5 h-5" />
        </button>
      </form>
    </Sheet>
  );
}
