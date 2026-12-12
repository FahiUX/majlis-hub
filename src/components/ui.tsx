import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Ban, BadgeCheck, ChevronLeft, CircleCheck, CircleX, Clock, Hourglass, Lock, PartyPopper, Send, ShieldCheck, Star, X } from 'lucide-react';
import { back } from '../router';
import { getLang, tx } from '../prefs';
import { FALLBACK_IMG } from '../data/mock';
import type { BookingStatus, CategoryId, Vendor } from '../data/types';
import { TempaPose, type TempaPoseName } from './TempaPose';

export { TempaPose, type TempaPoseName };
export { WeaveRibbon, ThreadTie } from './WeaveRibbon';

/* ---------- format ---------- */
export const rm = (n: number) => 'RM\u00A0' + Math.round(n).toLocaleString('en-MY');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_MS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const DAYS_MS = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
export const fmtDate = (iso: string, withDay = false) => {
  const d = new Date(iso + 'T00:00:00');
  const ms = getLang() === 'ms', M = ms ? MONTHS_MS : MONTHS, D = ms ? DAYS_MS : DAYS;
  return `${withDay ? D[d.getDay()] + ', ' : ''}${d.getDate()}\u00A0${M[d.getMonth()]}\u00A0${d.getFullYear()}`;
};
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
/** "1 day" / "3 days" (R16). BM nouns don't pluralise: the singular is translated. */
export const plural = (n: number, one: string, many = one + 's') => getLang() === 'ms' ? `${n} ${tx(one)}` : `${n} ${n === 1 ? one : many}`;
/** tactile press feedback for every tappable (reduced-motion safe; disabled stays still) */
export const PRESS = 'motion-safe:enabled:active:scale-[0.97] transition-[transform,background-color,border-color,color] duration-150 ease-out [-webkit-tap-highlight-color:transparent]';

/* ---------- buttons (height from padding: py-3.5 leading-5 = 48px) ---------- */
type BtnVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
const BTN: Record<BtnVariant, string> = {
  primary: 'bg-hijau text-white hover:bg-pekat',
  secondary: 'bg-surface border border-line2 text-ink hover:bg-sunk',
  danger: 'bg-surface border border-bahaya/40 text-bahaya',
  ghost: 'text-hijau hover:bg-sunk',
};
/** disabled = readable muted on sunk (never faded opacity or lilac); the label says why (R7) */
const BTN_OFF = 'disabled:bg-sunk disabled:text-muted disabled:border-line disabled:cursor-not-allowed';
export function Button({ variant = 'primary', block, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; block?: boolean }) {
  return (
    <button {...p} className={cx('inline-flex flex-row items-center justify-center gap-2 px-5 py-3.5 leading-5 rounded-[10px] text-[15px] font-semibold whitespace-nowrap', PRESS, BTN[variant], BTN_OFF, block ? 'flex-1 min-w-0' : 'w-fit shrink-0', className)}>
      {children}
    </button>
  );
}

/** filter chip: 36px visual, 44px hit area (before: pseudo), aria-pressed for state */
export function Chip({ on, children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return (
    <button aria-pressed={on} {...p} className={cx('relative inline-flex flex-row items-center gap-1.5 px-3.5 py-2 leading-5 rounded-full border text-sm font-medium w-fit shrink-0 whitespace-nowrap before:absolute before:-inset-y-1 before:inset-x-0', PRESS, on ? 'bg-pucuk-100 border-hijau text-hijau' : 'bg-surface border-line text-ink', className)}>
      {children}
    </button>
  );
}

export function Pill({ children, tone = 'hijau', className }: { children: ReactNode; tone?: 'hijau' | 'emas' | 'amaran' | 'muted' | 'bahaya' | 'white'; className?: string }) {
  const t = { hijau: 'bg-pucuk-100 text-hijau', emas: 'bg-emas-50 text-emas-teks', amaran: 'bg-amaran-50 text-amaran', muted: 'bg-sunk text-muted', bahaya: 'bg-bahaya-50 text-bahaya', white: 'bg-white/95 text-ink shadow-float' }[tone];
  return <span className={cx('inline-flex flex-row items-center gap-1 px-2.5 py-1 leading-4 rounded-full text-xs font-semibold w-fit shrink-0 whitespace-nowrap', t, className)}>{children}</span>;
}

export const VerifiedBadge = ({ v, onPhoto }: { v: Pick<Vendor, 'freelancer'>; onPhoto?: boolean }) => (
  <Pill tone={onPhoto ? 'white' : 'hijau'}>
    {v.freelancer ? <BadgeCheck className="w-3.5 h-3.5 shrink-0 text-hijau" /> : <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-hijau" />}
    {v.freelancer ? tx('Verified Freelancer') : tx('Verified')}
  </Pill>
);

export const Stars = ({ n, size = 14 }: { n: number; size?: number }) => (
  <span className="inline-flex flex-row items-center gap-0.5 w-fit shrink-0" aria-label={tx('{n} out of 5 stars', { n })}>
    {Array.from({ length: 5 }, (_, i) => <Star key={i} style={{ width: size, height: size }} className={cx('shrink-0', i < Math.round(n) ? 'fill-emas text-emas-teks' : 'fill-none text-line2')} />)}
  </span>
);

// tinted pill + leading icon; aubergine stays for actions only (Round 3 accent jobs)
const STATUS: Record<BookingStatus, [string, string, typeof Send]> = {
  requested: ['Requested', 'bg-sunk text-ink', Send],
  accepted: ['Accepted', 'bg-pucuk-100 text-hijau', CircleCheck],
  deposit_due: ['Booking fee due', 'bg-amaran-50 text-amaran', Hourglass],
  confirmed: ['Confirmed · date locked', 'bg-pucuk-100 text-hijau ring-1 ring-inset ring-hijau/40', Lock],
  completed: ['Completed', 'bg-emas-50 text-emas-teks', PartyPopper],
  reviewed: ['Reviewed', 'bg-emas-50 text-emas-teks', Star],
  declined: ['Declined', 'bg-sunk text-muted', CircleX],
  expired: ['Expired', 'bg-amaran-50 text-amaran', Clock],
  lapsed: ['Lapsed · date released', 'bg-sunk text-muted', CircleX],
  cancelled: ['Cancelled', 'bg-sunk text-muted', Ban],
};
export const statusLabel = (s: BookingStatus) => STATUS[s][0];
export const StatusChip = ({ s }: { s: BookingStatus }) => {
  const [label, cls, Icon] = STATUS[s];
  return <span className={cx('inline-flex flex-row items-center gap-1.5 px-2.5 py-1.5 leading-4 rounded-full text-[13px] font-semibold w-fit shrink-0 whitespace-nowrap', cls)}><Icon aria-hidden className="w-3.5 h-3.5 shrink-0" />{tx(label)}</span>;
};

/** shared event countdown: gold ring fills as vendors confirm (gold = time & celebration) */
export function Countdown({ days, pct, onDark }: { days: number; pct: number; onDark?: boolean }) {
  const r = 29, c = 2 * Math.PI * r;
  return (
    <span className="relative w-16 h-16 shrink-0 flex items-center justify-center" role="img" aria-label={tx('{days} days left, {pct}% of vendors confirmed', { days, pct: Math.round(pct) })}>
      <svg viewBox="0 0 64 64" className="absolute inset-0 w-16 h-16 -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" stroke={onDark ? 'rgba(255,255,255,.16)' : 'var(--color-sunk)'} strokeWidth="5" />
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--color-emas)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} />
      </svg>
      <span aria-hidden="true" className="relative w-fit flex flex-col items-center">
        <b className={cx('w-fit font-display text-xl leading-5 font-extrabold num', onDark ? 'text-white' : 'text-ink')}>{days}</b>
        <small className={cx('w-fit text-xs leading-3 font-semibold tracking-wider uppercase', onDark ? 'text-pucuk-200' : 'text-emas-teks')}>{tx('Days')}</small>
      </span>
    </span>
  );
}

/** one page title for every tab root (Nunito 800, 28/34) */
export const PageTitle = ({ children, className, onDark }: { children: ReactNode; className?: string; onDark?: boolean }) => (
  <h1 className={cx('w-full font-display text-[28px] leading-[34px] font-extrabold', onDark ? 'text-white' : 'text-ink', className)}>{children}</h1>
);

/** image with category fallback (new category photos may not exist yet) */
export function Img({ src, cat, alt, className }: { src: string; cat: CategoryId; alt: string; className?: string }) {
  return <img src={src} alt={alt} loading="lazy" className={cx('object-cover', className)} onError={e => { const el = e.currentTarget; if (!el.dataset.fb) { el.dataset.fb = '1'; el.src = FALLBACK_IMG[cat]; } }} />;
}

/* ---------- page chrome ---------- */
export function TopBar({ title, fallback = '/', right, transparent }: { title?: string; fallback?: string; right?: ReactNode; transparent?: boolean }) {
  return (
    <header className={cx('sticky top-0 z-20 w-full flex flex-row items-center gap-2 px-2 py-2', transparent ? '' : 'bg-kertas/95 backdrop-blur')}>
      <button aria-label={tx('Back')} onClick={() => back(fallback)} className={cx('w-11 h-11 shrink-0 rounded-full flex items-center justify-center', transparent ? 'bg-white/95 shadow-float' : 'hover:bg-sunk')}>
        <ChevronLeft className="w-6 h-6 shrink-0" />
      </button>
      <h1 className="flex-1 min-w-0 text-[17px] leading-6 font-semibold">{title && tx(title)}</h1>
      {right}
    </header>
  );
}

export function EmptyState({
  icon,
  pose,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  pose?: TempaPoseName;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="w-full flex flex-col items-center gap-3 px-6 py-10 text-center">
      {pose ? (
        <TempaPose pose={pose} size="lg" alt="" className="rounded-2xl mb-1" />
      ) : icon ? (
        <span className="w-14 h-14 shrink-0 rounded-full bg-sunk text-hijau flex items-center justify-center">
          {icon}
        </span>
      ) : null}
      <p className="w-full text-base font-semibold">{tx(title)}</p>
      {body && <p className="w-full text-sm text-body">{tx(body)}</p>}
      {action}
    </div>
  );
}

/* ---------- bottom sheet: scrim ink/48, 24px top corners, Esc + scrim close, focus moves in ---------- */
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // keep the latest onClose without re-running the effect, or every parent re-render steals focus from inputs (QA B1)
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end">
      <button aria-label={tx('Close')} className="absolute inset-0 bg-ink/48 cursor-default" onClick={onClose} />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={tx(title)} className="relative w-full flex flex-col bg-surface rounded-t-3xl overflow-hidden outline-none" style={{ maxHeight: '88%' }}>
        <div className="w-full flex flex-col gap-4 p-5 overflow-y-auto">
          <div className="w-full flex flex-row items-center gap-2">
            <h2 className="flex-1 min-w-0 text-lg font-semibold">{tx(title)}</h2>
            <button aria-label={tx('Close')} onClick={onClose} className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:bg-sunk"><X className="w-5 h-5 shrink-0" /></button>
          </div>
          {children}
        </div>
        {footer && <div className="w-full flex flex-row gap-3 p-4 bg-surface shadow-float">{footer}</div>}
      </div>
    </div>
  );
}

export const Divider = () => <div className="w-full h-px bg-line shrink-0" />;
