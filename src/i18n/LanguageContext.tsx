import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ES, ES_PATTERNS } from './es.ts';

// English is the source language: every string in the code is written in English and doubles as
// its own lookup key. Spanish comes from the dictionary in es.ts. Anything without a Spanish entry
// (asset IDs, facility names, part numbers) is shown exactly as written, so nothing ever goes blank.

export type Lang = 'en' | 'es';
export type Vars = Record<string, string | number>;

const STORAGE_KEY = 'faultfinder.lang.v1';

function loadLang(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'es' ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s);

/** Translate one English string into the given language. Exported for code outside React components. */
export function translate(lang: Lang, s: string, vars?: Vars): string {
  if (lang === 'en' || !s) return fill(s, vars);
  const exact = ES[s];
  if (exact !== undefined) return fill(exact, vars);
  for (const [re, to] of ES_PATTERNS) {
    if (re.test(s)) return fill(s.replace(re, to), vars);
  }
  return fill(s, vars);
}

interface LangValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Translate an English string. `{name}` placeholders are filled from vars. */
  t: (s: string, vars?: Vars) => string;
}

const LangContext = createContext<LangValue>({ lang: 'en', setLang: () => undefined, t: (s, v) => fill(s, v) });

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(loadLang);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* storage unavailable (private mode): the choice lasts for this visit only */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<LangValue>(() => ({ lang, setLang, t: (s, vars) => translate(lang, s, vars) }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** Small EN | ES segmented switch. */
export function LanguageSwitch({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useLang();
  const options: Array<[Lang, string, string]> = [
    ['en', 'EN', 'English'],
    ['es', 'ES', 'Español'],
  ];
  return (
    <div className={`inline-flex rounded-lg bg-slate-200/70 p-0.5 gap-0.5 ${className}`} role="group" aria-label={t('Language')}>
      {options.map(([code, short, name]) => (
        <button
          key={code}
          type="button"
          lang={code}
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          aria-label={name}
          className={`min-h-9 min-w-10 px-2 rounded-md text-[12px] font-semibold cursor-pointer ${lang === code ? 'bg-white shadow-sm text-slate-900' : 'text-slate-600'}`}
        >
          {short}
        </button>
      ))}
    </div>
  );
}
