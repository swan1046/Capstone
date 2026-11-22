import React, { useEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { GLOSSARY, GLOSSARY_ES, GlossaryKey } from '../data/glossary.ts';
import { Lang, useLang } from '../i18n/LanguageContext.tsx';

const entry = (k: GlossaryKey, lang: Lang) => (lang === 'es' ? GLOSSARY_ES[k] : GLOSSARY[k]);

// Tap-to-explain tooltip. Hover tooltips don't exist on iPhone/iPad, so terms open on tap
// (and on hover/focus with a mouse). Tapping anywhere else, scrolling or Escape closes it.

let closeOpen: (() => void) | null = null; // only one explanation open at a time

function useTip() {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const ref = useRef<HTMLButtonElement>(null);
  const close = () => setRect(null);
  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation(); // don't trigger the row or label this term sits in
    if (rect) return close();
    closeOpen?.();
    closeOpen = close;
    setRect(ref.current!.getBoundingClientRect());
  };
  useEffect(() => {
    if (!rect) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('pointerdown', close);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [rect]);
  return { ref, rect, toggle };
}

function Bubble({ k, rect }: { k: GlossaryKey; rect: DOMRect }) {
  const { lang } = useLang();
  const g = entry(k, lang);
  const width = Math.min(300, window.innerWidth - 32);
  const left = Math.max(16, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - 16));
  const below = rect.bottom + 180 < window.innerHeight;
  const style: React.CSSProperties = below ? { top: rect.bottom + 8, left, width } : { bottom: window.innerHeight - rect.top + 8, left, width };
  return (
    <span
      role="tooltip"
      onPointerDown={(e) => e.stopPropagation()}
      style={style}
      className="fixed z-[60] block rounded-xl bg-slate-900 text-white p-3 text-left shadow-xl normal-case tracking-normal font-normal"
    >
      <span className="block text-[14px] font-semibold mb-0.5">
        {g.term}
        {/* Spanish entries name the English OEM term, the one in service manuals and the CMMS */}
        {'en' in g && g.en && <span className="font-normal text-slate-300"> · EN: {g.en}</span>}
      </span>
      <span className="block text-[14px] leading-snug text-slate-200">{g.text}</span>
    </span>
  );
}

/** Inline term with a dotted underline. Children default to the glossary's term name. */
export function Term({ k, children }: { k: GlossaryKey; children?: React.ReactNode }) {
  const { ref, rect, toggle } = useTip();
  const { lang, t } = useLang();
  const g = entry(k, lang);
  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={toggle}
        onPointerDown={(e) => e.stopPropagation()}
        aria-expanded={!!rect}
        aria-label={t('{term}: what does this mean?', { term: typeof children === 'string' ? children : g.term })}
        className="inline underline decoration-dotted decoration-2 decoration-current/50 underline-offset-[3px] cursor-help [text-transform:inherit] [letter-spacing:inherit]"
      >
        {children ?? g.term}
      </button>
      {rect && <Bubble k={k} rect={rect} />}
    </>
  );
}

/** Small (i) button for labels that come from data and can't be underlined inline. */
export function InfoTip({ k }: { k: GlossaryKey }) {
  const { ref, rect, toggle } = useTip();
  const { lang, t } = useLang();
  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={toggle}
        onPointerDown={(e) => e.stopPropagation()}
        aria-expanded={!!rect}
        aria-label={t('What is {term}?', { term: entry(k, lang).term })}
        className="inline-flex align-middle items-center justify-center w-7 h-7 -my-1.5 rounded-full text-slate-400 active:bg-slate-100 cursor-help"
      >
        <Info className="w-4 h-4" />
      </button>
      {rect && <Bubble k={k} rect={rect} />}
    </>
  );
}
