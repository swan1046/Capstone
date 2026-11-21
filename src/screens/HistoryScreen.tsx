import React, { useEffect, useState } from 'react';
import { ChevronRight, LogOut, Trash2 } from 'lucide-react';
import { Button, Card, Chip, SectionTitle } from '../ui/kit.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { isNativeApp } from '../lib/platform.ts';
import { NATIVE_SIGN_IN_NOTE } from '../job/steps.tsx';
import { useLang } from '../i18n/LanguageContext.tsx';
import { SavedBenchSession, deleteBenchSession, deleteDiagnosticCase, subscribeBenchSessions } from '../services/userDataService.ts';

// Saved summaries always start with the English outcome title (see CloseStep), whatever language was on screen.
function outcomeChip(summary: string, t: (s: string) => string) {
  if (/^Returned to service/.test(summary)) return <Chip tone="green">{t('Returned to service')}</Chip>;
  if (/^Escalated/.test(summary)) return <Chip tone="red">{t('Escalated')}</Chip>;
  if (/^Kept tagged out/.test(summary)) return <Chip tone="red">{t('Tagged out')}</Chip>;
  return <Chip>{t('Saved')}</Chip>;
}

export function HistoryScreen() {
  const { user, userProfile, loading, signIn, signOut } = useAuth();
  const { t, lang } = useLang();
  const [sessions, setSessions] = useState<SavedBenchSession[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setSessions([]);
      return;
    }
    return subscribeBenchSessions(user.uid, setSessions);
  }, [user]);

  if (loading) return <p className="text-slate-500">{t('Loading…')}</p>;

  if (!user) {
    return (
      <Card className="p-6 text-center max-w-md mx-auto">
        <h2 className="text-[20px] font-bold">{t('Your bench jobs')}</h2>
        {isNativeApp ? (
          <p className="text-[15px] text-slate-600 mt-1">{t(NATIVE_SIGN_IN_NOTE)}</p>
        ) : (
          <>
            <p className="text-[15px] text-slate-600 mt-1 mb-4">{t('Sign in to save jobs and see them on any iPhone or iPad.')}</p>
            <Button full onClick={() => signIn().catch(() => undefined)}>{t('Sign in with Google')}</Button>
          </>
        )}
      </Card>
    );
  }

  const remove = async (s: SavedBenchSession) => {
    if (!window.confirm(t('Delete the saved job for {pump}? This cannot be undone.', { pump: s.assetId || t('this pump') }))) return;
    if (s.caseId) await deleteDiagnosticCase(user.uid, s.caseId);
    else await deleteBenchSession(user.uid, s.id);
  };

  return (
    <div>
      <Card className="p-4 flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center">{(userProfile?.displayName || user.email || '?')[0].toUpperCase()}</div>
        <div className="flex-1 min-w-0">
          <p className="text-[16px] font-semibold truncate">{userProfile?.displayName || t('Technician')}</p>
          <p className="text-[13px] text-slate-500 truncate">{userProfile?.techId ? `${userProfile.techId} · ` : ''}{userProfile?.facility || user.email}</p>
        </div>
        <Button variant="ghost" onClick={() => signOut()}><LogOut className="w-4 h-4" /> {t('Sign out')}</Button>
      </Card>

      <SectionTitle>{t('Saved jobs ({n})', { n: sessions.length })}</SectionTitle>
      {sessions.length === 0 && <Card className="p-5 text-[15px] text-slate-600">{t('No saved jobs yet. Finish a bench job and tap “Save to History”.')}</Card>}
      <Card>
        {sessions.map((s) => (
          <div key={s.id} className="border-b border-slate-100 last:border-0">
            <button onClick={() => setOpen(open === s.id ? null : s.id)} className="w-full text-left flex items-center gap-3 px-4 min-h-16 py-3 active:bg-slate-50 cursor-pointer" aria-expanded={open === s.id}>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold"><span className="font-mono">{s.assetId || t('Pump')}</span> · {s.errorCode}</p>
                <p className="text-[13px] text-slate-500 truncate">{new Date(s.date).toLocaleString(lang === 'es' ? 'es' : [], { dateStyle: 'medium', timeStyle: 'short' })} · {s.topCause ? t(s.topCause) : s.reportedProblem}</p>
              </div>
              {outcomeChip(s.questionsSummary, t)}
              <ChevronRight className={`w-5 h-5 text-slate-400 transition-transform ${open === s.id ? 'rotate-90' : ''}`} />
            </button>
            {open === s.id && (
              <div className="px-4 pb-4 space-y-2 text-[14px] text-slate-700">
                {s.reportedProblem && <p><b>{t('Reported:')}</b> {s.reportedProblem}</p>}
                {s.notes && <p>{s.notes}</p>}
                {s.questionsGenerated?.length > 0 && (
                  <ul className="list-disc pl-5">{s.questionsGenerated.map((q) => <li key={q}>{t(q)}</li>)}</ul>
                )}
                <Button variant="ghost" className="!px-0 text-red-700" onClick={() => remove(s)}><Trash2 className="w-4 h-4" /> {t('Delete')}</Button>
              </div>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}
