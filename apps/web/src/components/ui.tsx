import { useEffect, useId, useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { AlertTriangle, Check, X } from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Logo                                                                */
/* ------------------------------------------------------------------ */

export function Logo({ size = 30, withText = true, className = '' }: { size?: number; withText?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <path d="M8 2h48l6 6v48l-6 6H8l-6-6V8l6-6Z" fill="#111612" stroke="#344033" strokeWidth="2" />
        <path d="M15 16h10l7 20 7-20h10L36.5 49h-9L15 16Z" fill="#C8FF3D" />
        <path d="M42 16 34.4 35.6 38 45 53 16H42Z" fill="#9FE22E" opacity="0.55" />
      </svg>
      {withText && (
        <span className="font-display text-[22px] font-extrabold uppercase leading-none tracking-[0.08em] text-ink">
          VY<span className="text-lime">TRON</span>
        </span>
      )}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

export function toast(msg: string, kind: 'ok' | 'err' = 'ok') {
  window.dispatchEvent(new CustomEvent('vy-toast', { detail: { msg, kind } }));
}

export function Toaster() {
  const [items, setItems] = useState<{ id: number; msg: string; kind: 'ok' | 'err' }[]>([]);
  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ msg: string; kind: 'ok' | 'err' }>).detail;
      const id = Date.now() + Math.random();
      setItems((prev) => [...prev.slice(-2), { id, ...detail }]);
      window.setTimeout(() => setItems((prev) => prev.filter((i) => i.id !== id)), 3800);
    };
    window.addEventListener('vy-toast', handler);
    return () => window.removeEventListener('vy-toast', handler);
  }, []);
  return (
    <div className="pointer-events-none fixed left-1/2 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2" aria-live="polite">
      {items.map((it) => (
        <div
          key={it.id}
          role={it.kind === 'err' ? 'alert' : 'status'}
          className="anim-in flex items-start gap-3 rounded-xl border px-4 py-3 text-[13.5px] font-medium shadow-2xl"
          style={{
            background: it.kind === 'err' ? '#1f0f0d' : '#10160d',
            borderColor: it.kind === 'err' ? 'rgba(255,107,94,0.5)' : 'rgba(200,255,61,0.45)',
            color: it.kind === 'err' ? '#ffd4cf' : '#e9ffc2',
          }}
        >
          <span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md ${it.kind === 'err' ? 'bg-danger/20 text-danger' : 'bg-lime/20 text-lime'}`}>
            {it.kind === 'err' ? <AlertTriangle size={12} /> : <Check size={13} strokeWidth={3} />}
          </span>
          <span className="leading-snug">{it.msg}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Estrutura                                                           */
/* ------------------------------------------------------------------ */

export function PageHeader({ title, subtitle, action, kicker }: { title: string; subtitle?: string; action?: ReactNode; kicker?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div className="min-w-0">
        {kicker && <div className="eyebrow mb-2.5">{kicker}</div>}
        <h1 className="display-lg text-ink">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function SectionTitle({ children, action, className = '' }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={`mb-4 flex items-center justify-between gap-3 ${className}`}>
      <h2 className="flex items-center gap-2.5 font-display text-[19px] font-extrabold uppercase leading-none tracking-[0.045em] text-ink">
        <span className="h-3.5 w-[3px] shrink-0 bg-lime" aria-hidden="true" />
        {children}
      </h2>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-line-strong bg-surface/70 px-6 py-11 text-center">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-30 [mask-image:radial-gradient(60%_60%_at_50%_40%,black,transparent)]" />
      <div className="relative mb-4 flex size-12 items-center justify-center rounded-xl border border-lime/25 bg-lime/10 text-lime">
        <Icon size={22} />
      </div>
      <h3 className="relative font-display text-[20px] font-extrabold uppercase tracking-[0.03em]">{title}</h3>
      <p className="relative mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{text}</p>
      {action && <div className="relative mt-5">{action}</div>}
    </div>
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1.5 block text-xs text-danger" role="alert">{error}</span>}
    </label>
  );
}

export function ProgressBar({ value, className = '', tone = 'lime' }: { value: number; className?: string; tone?: 'lime' | 'muted' }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`h-1.5 w-full overflow-hidden rounded-full bg-[#222b23] ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
    >
      <div
        className="h-full rounded-full transition-[width] duration-700"
        style={{ width: `${pct}%`, background: tone === 'lime' ? 'var(--color-lime)' : '#6b776d', transitionTimingFunction: 'cubic-bezier(0.16,1,0.3,1)' }}
      />
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="no-scrollbar -mx-1 mb-4 overflow-x-auto px-1 pb-1" role="tablist">
      <div className="inline-flex min-w-full gap-1 rounded-xl border border-line bg-surface p-1 sm:min-w-0">
        {tabs.map((t) => {
          const active = value === t.value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(t.value)}
              className={`flex-1 shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] transition sm:flex-none ${
                active ? 'bg-lime text-[#0a1002] shadow-[0_6px_18px_-8px_rgba(200,255,61,0.7)]' : 'text-muted hover:bg-card hover:text-ink'
              }`}
            >
              {t.label}
              {typeof t.count === 'number' && <span className={`ml-1.5 ${active ? 'opacity-70' : 'opacity-60'}`}>{t.count}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modal / Sheet                                                       */
/* ------------------------------------------------------------------ */

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  variant = 'sheet',
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  variant?: 'sheet' | 'center';
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className={`fixed inset-0 z-[80] flex justify-center bg-black/75 ${variant === 'sheet' ? 'items-end sm:items-center sm:p-4' : 'items-center p-4'}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`anim-sheet flex max-h-[90dvh] w-full flex-col overflow-hidden border border-line-strong bg-card shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)] ${maxWidth} ${
          variant === 'sheet' ? 'rounded-t-3xl sm:rounded-2xl' : 'rounded-2xl'
        }`}
      >
        {title && (
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="font-display text-[22px] font-extrabold uppercase leading-none tracking-[0.03em]">{title}</h2>
            <button type="button" onClick={onClose} className="btn btn-ghost btn-icon" aria-label="Fechar">
              <X size={18} />
            </button>
          </div>
        )}
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="safe-bottom border-t border-line bg-surface/70 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Indicadores e gráficos (SVG puro)                                   */
/* ------------------------------------------------------------------ */

export function Ring({ value, size = 92, stroke = 9, label, sublabel, color = '#C8FF3D', track = '#242c26' }: { value: number; size?: number; stroke?: number; label?: ReactNode; sublabel?: string; color?: string; track?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(pct)}%${sublabel ? ` — ${sublabel}` : ''}`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="butt"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16,1,0.3,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        {label ?? <span className="num text-[18px] font-bold">{Math.round(pct)}%</span>}
        {sublabel && <span className="mono-label mt-1.5 text-[9px] text-muted">{sublabel}</span>}
      </div>
    </div>
  );
}

export function AreaChart({ values, labels, height = 120, color = '#C8FF3D', showDots = false }: { values: number[]; labels?: string[]; height?: number; color?: string; showDots?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const W = 320;
  const H = height;
  const padX = 6;
  const padY = 12;
  const safe = values.length > 0 ? values : [0, 0];
  const max = Math.max(...safe, 1);
  const min = Math.min(...safe, 0);
  const range = max - min || 1;
  const pts = safe.map((v, i) => {
    const x = safe.length === 1 ? W / 2 : padX + (i / (safe.length - 1)) * (W - padX * 2);
    const y = padY + (1 - (v - min) / range) * (H - padY * 2);
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1]?.[0] ?? 0},${H} L${pts[0]?.[0] ?? 0},${H} Z`;
  const gid = `vy-area-${uid}`;
  const last = pts[pts.length - 1];
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" preserveAspectRatio="none" style={{ height }} role="img" aria-label="Gráfico de evolução">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.26" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="#232c24" strokeDasharray="2 6" strokeWidth="1" />
        ))}
        {safe.length > 0 && <path d={area} fill={`url(#${gid})`} />}
        {safe.length > 0 && <path d={line} fill="none" stroke={color} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
        {showDots && pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill="#0b0f0c" stroke={color} strokeWidth="1.8" />)}
        {last && !showDots && (
          <>
            <circle cx={last[0]} cy={last[1]} r="6" fill={color} opacity="0.18" />
            <circle cx={last[0]} cy={last[1]} r="2.8" fill={color} />
          </>
        )}
      </svg>
      {labels && (
        <div className="mono-label mt-2 flex justify-between text-[9.5px] text-muted">
          {labels.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
      )}
    </div>
  );
}

export function BarChart({ data, height = 130, highlightLast = true }: { data: { label: string; value: number }[]; height?: number; highlightLast?: boolean }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-1.5 sm:gap-2" style={{ height }}>
      {data.map((d, i) => {
        const h = Math.max(4, (d.value / max) * (height - 30));
        const active = highlightLast && i === data.length - 1;
        return (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className={`num text-[10px] font-semibold ${d.value > 0 ? 'text-ink' : 'text-transparent'}`}>{d.value > 0 ? d.value : '0'}</span>
            <div
              className="w-full max-w-[28px] rounded-t-[3px] transition-all duration-500"
              style={{ height: h, background: active ? 'var(--color-lime)' : d.value > 0 ? 'rgba(200,255,61,0.32)' : '#1c241d' }}
            />
            <span className={`mono-label text-[9px] ${active ? 'text-lime' : 'text-muted'}`}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, accent = false }: { icon: LucideIcon; label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className={`card card-hover overflow-hidden p-4 ${accent ? 'card-lime' : ''}`}>
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <span className="mono-label text-[9.5px] leading-tight text-muted">{label}</span>
        <span className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${accent ? 'bg-lime text-[#0a1002]' : 'border border-line bg-card2 text-lime'}`}>
          <Icon size={14} />
        </span>
      </div>
      <div className="num text-[24px] font-bold leading-none tracking-tight text-ink sm:text-[27px]">{value}</div>
      {hint && <div className="mt-2 text-[12px] text-muted">{hint}</div>}
    </div>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} aria-hidden="true" />;
}

export function PillSwitch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full border transition ${checked ? 'border-lime bg-lime' : 'border-line-strong bg-card2'}`}
    >
      <span className={`absolute top-0.5 size-[22px] rounded-full shadow transition-all ${checked ? 'left-[22px] bg-[#0a1002]' : 'left-0.5 bg-ink'}`} />
    </button>
  );
}
