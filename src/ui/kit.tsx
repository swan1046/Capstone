import React from 'react';
import { X } from 'lucide-react';
import { useLang } from '../i18n/LanguageContext.tsx';

// Small set of touch-first building blocks shared by every screen.
// Tap targets are at least 44pt tall, per Apple's Human Interface Guidelines.

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
export function Button({
  variant = 'primary',
  full,
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; full?: boolean }) {
  const styles: Record<Variant, string> = {
    primary: 'bg-emerald-600 text-white active:bg-emerald-700 disabled:bg-slate-300',
    secondary: 'bg-white text-slate-900 border border-slate-300 active:bg-slate-100 disabled:text-slate-400',
    danger: 'bg-red-600 text-white active:bg-red-700 disabled:bg-slate-300',
    ghost: 'bg-transparent text-emerald-700 active:bg-emerald-50 disabled:text-slate-400',
  };
  return (
    <button
      {...rest}
      className={cx(
        'min-h-12 px-5 rounded-xl text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed',
        styles[variant],
        full && 'w-full',
        className
      )}
    >
      {children}
    </button>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cx('bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.04)]', className)}>{children}</div>;
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between px-1 mb-2 mt-6 first:mt-0">
      <h2 className="text-[13px] font-semibold uppercase tracking-wide text-slate-500">{children}</h2>
      {action}
    </div>
  );
}

type Tone = 'red' | 'amber' | 'green' | 'blue' | 'slate';
const toneStyles: Record<Tone, { box: string; icon: string; title: string }> = {
  red: { box: 'bg-red-50 border-red-200', icon: 'text-red-600', title: 'text-red-900' },
  amber: { box: 'bg-amber-50 border-amber-200', icon: 'text-amber-600', title: 'text-amber-900' },
  green: { box: 'bg-emerald-50 border-emerald-200', icon: 'text-emerald-600', title: 'text-emerald-900' },
  blue: { box: 'bg-sky-50 border-sky-200', icon: 'text-sky-600', title: 'text-sky-900' },
  slate: { box: 'bg-slate-50 border-slate-200', icon: 'text-slate-500', title: 'text-slate-900' },
};

export function Banner({
  tone,
  icon: Icon,
  title,
  children,
}: {
  tone: Tone;
  icon: React.ComponentType<{ className?: string }>;
  title: React.ReactNode;
  children?: React.ReactNode;
}) {
  const t = toneStyles[tone];
  return (
    <div className={cx('rounded-2xl border p-4 flex gap-3', t.box)}>
      <Icon className={cx('w-6 h-6 shrink-0 mt-0.5', t.icon)} />
      <div className="min-w-0 space-y-1">
        <p className={cx('font-semibold text-[15px] leading-snug', t.title)}>{title}</p>
        {children && <div className="text-[14px] text-slate-700 leading-relaxed">{children}</div>}
      </div>
    </div>
  );
}

const chipTones: Record<Tone, string> = {
  red: 'bg-red-100 text-red-800',
  amber: 'bg-amber-100 text-amber-900',
  green: 'bg-emerald-100 text-emerald-800',
  blue: 'bg-sky-100 text-sky-800',
  slate: 'bg-slate-100 text-slate-700',
};
export function Chip({ tone = 'slate', children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap', chipTones[tone])}>{children}</span>;
}

export function Row({
  title,
  subtitle,
  right,
  onClick,
  leading,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  right?: React.ReactNode;
  onClick?: () => void;
  leading?: React.ReactNode;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className={cx(
        'w-full text-left flex items-center gap-3 px-4 min-h-14 py-3 border-b border-slate-100 last:border-0',
        onClick && 'active:bg-slate-50 cursor-pointer'
      )}
    >
      {leading}
      <div className="min-w-0 flex-1">
        <div className="text-[15px] text-slate-900 font-medium break-words">{title}</div>
        {subtitle && <div className="text-[13px] text-slate-500 mt-0.5">{subtitle}</div>}
      </div>
      {right}
    </Tag>
  );
}

export function Field({ label, hint, children }: { label: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 mb-1.5">
        <span className="text-[14px] font-semibold text-slate-800">{label}</span>
        {hint && <span className="text-[12px] text-slate-500">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export const inputClass =
  'w-full min-h-12 rounded-xl border border-slate-300 bg-white px-3.5 text-[16px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500';

/** Two-option toggle used for Pass / Fail style answers. */
export function Toggle2<T extends string>({
  value,
  options,
  onChange,
}: {
  value?: T;
  options: Array<{ value: T; label: string; tone: 'green' | 'red' }>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={active}
            className={cx(
              'min-h-10 min-w-[72px] px-3 rounded-lg text-[14px] font-semibold cursor-pointer transition-colors',
              active ? (o.tone === 'green' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white') : 'text-slate-600'
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Bottom sheet on iPhone, right-side panel on iPad. */
export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { t } = useLang();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="relative w-full md:w-[420px] h-[85dvh] md:h-full bg-white rounded-t-3xl md:rounded-none shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-4 h-14 border-b border-slate-200 shrink-0">
          <h2 className="text-[17px] font-semibold">{title}</h2>
          <button onClick={onClose} aria-label={t('Close')} className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center active:bg-slate-100 cursor-pointer">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        <div className="flex-1 min-h-0 flex flex-col">{children}</div>
      </div>
    </div>
  );
}

export function UsbIllustration({ connected }: { connected?: boolean }) {
  const { t } = useLang();
  return (
    <svg viewBox="0 0 320 120" className="w-full max-w-[320px] h-auto" role="img" aria-label={t('Tablet connected to an infusion pump module by a USB-C cable')}>
      <rect x="8" y="14" width="96" height="92" rx="12" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
      <rect x="18" y="24" width="76" height="66" rx="4" fill="#ecfdf5" />
      <circle cx="56" cy="98" r="3" fill="#94a3b8" />
      <path d="M104 60 C150 60, 160 60, 206 60" fill="none" stroke={connected ? '#059669' : '#94a3b8'} strokeWidth="4" strokeLinecap="round" strokeDasharray={connected ? '0' : '6 7'} />
      <rect x="140" y="50" width="34" height="20" rx="10" fill={connected ? '#059669' : '#e2e8f0'} />
      <text x="157" y="64" textAnchor="middle" fontSize="10" fontWeight="700" fill={connected ? '#fff' : '#475569'} fontFamily="-apple-system, system-ui, sans-serif">USB-C</text>
      <rect x="206" y="10" width="104" height="100" rx="10" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
      <rect x="218" y="22" width="80" height="26" rx="4" fill="#0f172a" />
      <text x="258" y="39" textAnchor="middle" fontSize="10" fill="#6ee7b7" fontFamily="ui-monospace, monospace">8100</text>
      <rect x="218" y="56" width="80" height="42" rx="6" fill="#f1f5f9" stroke="#cbd5e1" />
      <circle cx="304" cy="18" r="4" fill={connected ? '#059669' : '#cbd5e1'} />
    </svg>
  );
}
