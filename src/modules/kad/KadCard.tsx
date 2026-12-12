import { CalendarPlus, MapPin, Navigation } from 'lucide-react';
import { PRESS, cx, fmtDate } from '../../components/ui';
import { tx, usePrefs } from '../../prefs';
import type { Invitation } from '../../data/types';

export type KadType = 'wedding' | 'aqiqah' | 'birthday' | 'corporate' | 'other';
export type KadTemplate = Invitation['template'] | 'confetti' | 'blossom';
export type Accent = NonNullable<Invitation['accent']>;

export interface KadMeta {
  eventType?: KadType;
  template?: KadTemplate;
  dressCode?: string;
}

const META_KEY = 'weev.kad.meta';
const LEGACY_DRESS_KEY = 'weev.kad.dressCode';

export const DEFAULT_DRESS_CODE = 'Smart traditional · Baju Melayu / Baju Kurung';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** stable, human-readable invite ID for #/jemputan/<id> */
export function inviteIdOf(inv: Invitation): string {
  const name = slugify(inv.bride || inv.groom || 'majlis').slice(0, 24) || 'majlis';
  const date = slugify(inv.date || '');
  return date ? `${name}-${date}` : name;
}

export function getKadMeta(): KadMeta {
  try {
    const raw = JSON.parse(localStorage.getItem(META_KEY) ?? '{}') as KadMeta;
    if (raw.dressCode === undefined) {
      const legacy = localStorage.getItem(LEGACY_DRESS_KEY);
      if (legacy !== null) raw.dressCode = legacy;
    }
    return raw;
  } catch {
    return {};
  }
}

export function setKadMeta(patch: Partial<KadMeta>): KadMeta {
  const next = { ...getKadMeta(), ...patch };
  try { localStorage.setItem(META_KEY, JSON.stringify(next)); } catch { /* private mode */ }
  return next;
}

export function inferKadType(eventType?: string): KadType {
  const t = (eventType ?? '').toLowerCase();
  if (t.includes('aqiqah') || t.includes('feast') || t.includes('kenduri')) return 'aqiqah';
  if (t.includes('birthday') || t.includes('hari jadi')) return 'birthday';
  if (t.includes('corp') || t.includes('company') || t.includes('annual')) return 'corporate';
  if (t.includes('wed') || t.includes('kahwin') || t.includes('nikah')) return 'wedding';
  return t ? 'other' : 'wedding';
}

export interface KadTypeConfig {
  id: KadType;
  label: string;
  heading: string;
  defaultTemplate: KadTemplate;
  primaryLabel: string;
  primaryPlaceholder: string;
  secondaryLabel: string;
  secondaryPlaceholder: string;
  secondaryRequired: boolean;
  hostLabel: string;
  hostIntro: (hosts: string) => string;
  defaultGreeting: string;
  shareLine: (inv: Invitation, dateLabel: string, link: string) => string;
  icsTitle: (inv: Invitation) => string;
}

export const KAD_TYPES: KadTypeConfig[] = [
  {
    id: 'wedding',
    label: 'Wedding',
    heading: 'Wedding Invitation',
    defaultTemplate: 'songket',
    primaryLabel: "Bride's name",
    primaryPlaceholder: 'e.g. Nurul Aina',
    secondaryLabel: "Groom's name",
    secondaryPlaceholder: 'e.g. Muhammad Hakim',
    secondaryRequired: true,
    hostLabel: "Parents' names (hosts)",
    hostIntro: h => `With great joy, ${h || 'our families'} cordially invite you to the wedding of`,
    defaultGreeting: 'And among His signs is that He created for you mates from among yourselves, that you may dwell in tranquility with them. (Ar-Rum: 21)',
    shareLine: (inv, d, link) => tx("You're invited to {a} & {b}'s wedding on {date}! Please RSVP here: {link}", { a: inv.bride, b: inv.groom, date: d, link }),
    icsTitle: inv => tx("{a} & {b}'s Wedding", { a: inv.bride, b: inv.groom }),
  },
  {
    id: 'aqiqah',
    label: 'Aqiqah',
    heading: 'Aqiqah Invitation',
    defaultTemplate: 'blossom',
    primaryLabel: "Baby's name",
    primaryPlaceholder: 'e.g. Baby Rayyan Mikhail',
    secondaryLabel: 'Subtitle (optional)',
    secondaryPlaceholder: 'e.g. Son of Hakim & Aina',
    secondaryRequired: false,
    hostLabel: "Parents' names (hosts)",
    hostIntro: h => `With gratitude, ${h || 'our family'} warmly invite you to the aqiqah & kesyukuran of`,
    defaultGreeting: 'May our little one grow in health, faith, and kindness — thank you for sharing in our joy.',
    shareLine: (inv, d, link) => tx("You're invited to {a}'s Aqiqah on {date}! Please RSVP here: {link}", { a: inv.bride, date: d, link }),
    icsTitle: inv => tx("{a}'s Aqiqah", { a: inv.bride }),
  },
  {
    id: 'birthday',
    label: 'Birthday',
    heading: 'Birthday Party',
    defaultTemplate: 'confetti',
    primaryLabel: "Birthday person's name",
    primaryPlaceholder: 'e.g. Hana Sofea',
    secondaryLabel: 'Age or milestone (optional)',
    secondaryPlaceholder: 'e.g. Turning 5!',
    secondaryRequired: false,
    hostLabel: 'Hosted by',
    hostIntro: h => `Come celebrate with ${h || 'us'} for the birthday of`,
    defaultGreeting: "Good food, great company, and cake — we can't wait to celebrate together!",
    shareLine: (inv, d, link) => tx("You're invited to {a}'s birthday party on {date}! Please RSVP here: {link}", { a: inv.bride, date: d, link }),
    icsTitle: inv => tx("{a}'s Birthday Party", { a: inv.bride }),
  },
  {
    id: 'corporate',
    label: 'Corporate',
    heading: 'Event Invitation',
    defaultTemplate: 'moden',
    primaryLabel: 'Event title',
    primaryPlaceholder: 'e.g. Annual Appreciation Dinner',
    secondaryLabel: 'Company / department (optional)',
    secondaryPlaceholder: 'e.g. WEEV Technologies Sdn Bhd',
    secondaryRequired: false,
    hostLabel: 'Host / Organiser',
    hostIntro: h => `${h || 'Our team'} cordially invites you to`,
    defaultGreeting: 'Join us for an evening of insight, connection, and celebration.',
    shareLine: (inv, d, link) => tx("You're invited to {a} on {date}! Please RSVP here: {link}", { a: inv.bride, date: d, link }),
    icsTitle: inv => inv.bride || tx('Corporate Event'),
  },
  {
    id: 'other',
    label: 'Other',
    heading: "You're Invited",
    defaultTemplate: 'krim',
    primaryLabel: 'Event name',
    primaryPlaceholder: 'e.g. Housewarming & Hi-Tea',
    secondaryLabel: 'Subtitle (optional)',
    secondaryPlaceholder: 'e.g. Family & close friends',
    secondaryRequired: false,
    hostLabel: 'Hosted by',
    hostIntro: h => `${h || 'We'} warmly invite you to`,
    defaultGreeting: 'Your presence would mean the world to us. We hope to see you there!',
    shareLine: (inv, d, link) => tx("You're invited to {a} on {date}! Please RSVP here: {link}", { a: inv.bride, date: d, link }),
    icsTitle: inv => inv.bride || tx('Special Event'),
  },
];

export const kadTypeById = (id: KadType) => KAD_TYPES.find(t => t.id === id) ?? KAD_TYPES[0];
export const isDefaultGreeting = (text: string) => KAD_TYPES.some(t => t.defaultGreeting === text.trim());

export const PHOTOS: { src: string; name: string }[] = [
  { src: '', name: 'No photo' },
  { src: 'img/gen/couple.jpg', name: 'Garden' },
  { src: 'img/gen/planning.jpg', name: 'Cafe' },
];
export const ACCENTS: { id: Accent; name: string; swatch: string }[] = [
  { id: 'hijau', name: 'Aubergine', swatch: 'bg-hijau' },
  { id: 'emas', name: 'Gold', swatch: 'bg-emas' },
  { id: 'malam', name: 'Midnight', swatch: 'bg-malam' },
];

const DEFAULT_ACCENT: Record<KadTemplate, Accent> = {
  songket: 'emas',
  krim: 'emas',
  moden: 'hijau',
  emas: 'emas',
  confetti: 'emas',
  blossom: 'hijau',
};

const accentCls = (t: KadTemplate, a: Accent) =>
  t === 'songket'
    ? { hijau: 'text-pucuk-200', emas: 'text-emas', malam: 'text-white' }[a]
    : t === 'confetti'
      ? { hijau: 'text-hijau', emas: 'text-pink-teks', malam: 'text-malam' }[a]
      : { hijau: 'text-hijau', emas: 'text-emas-teks', malam: 'text-malam' }[a];

export const TEMPLATES: { id: KadTemplate; name: string }[] = [
  { id: 'songket', name: 'Midnight Songket' },
  { id: 'krim', name: 'Classic Cream' },
  { id: 'moden', name: 'Modern Minimal' },
  { id: 'emas', name: 'Golden Floral' },
  { id: 'confetti', name: 'Birthday Pop' },
  { id: 'blossom', name: 'Soft Blossom' },
];

const SKIN: Record<KadTemplate, { card: string; ink: string; soft: string; accent: string; rule: string }> = {
  songket: { card: 'bg-malam', ink: 'text-white', soft: 'text-pucuk-200', accent: 'text-emas', rule: 'bg-emas/60' },
  krim: { card: 'bg-kertas border border-emas/40', ink: 'text-ink', soft: 'text-body', accent: 'text-emas-teks', rule: 'bg-emas/50' },
  moden: { card: 'bg-surface shadow-card', ink: 'text-hijau', soft: 'text-muted', accent: 'text-hijau', rule: 'bg-hijau/30' },
  emas: { card: 'bg-emas-50', ink: 'text-ink', soft: 'text-body', accent: 'text-emas-teks', rule: 'bg-emas/60' },
  confetti: { card: 'bg-kertas border border-pink/35', ink: 'text-ink', soft: 'text-body', accent: 'text-pink-teks', rule: 'bg-pink/50' },
  blossom: { card: 'bg-pink-50 border border-pink/25', ink: 'text-ink', soft: 'text-body', accent: 'text-pink-teks', rule: 'bg-pink/40' },
};

/** names shrink so long ones still fit one card width */
const nameSize = (n: string) => (n.length > 22 ? 'text-[22px] leading-7' : n.length > 15 ? 'text-[26px] leading-8' : 'text-[32px] leading-10');

const pad2 = (n: number) => String(n).padStart(2, '0');

/** parse strings like "11:00 AM – 4:00 PM" into 24-hour start/end pairs */
function parseTimeRange(time: string): [{ h: number; m: number }, { h: number; m: number }] | null {
  const hits = [...time.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/gi)];
  const parsed = hits
    .map(m => {
      let h = Number(m[1]);
      const min = m[2] ? Number(m[2]) : 0;
      const ap = m[3]?.toLowerCase();
      if (ap === 'pm' && h < 12) h += 12;
      else if (ap === 'am' && h === 12) h = 0;
      return h >= 0 && h <= 23 && min >= 0 && min <= 59 ? { h, m: min } : null;
    })
    .filter((x): x is { h: number; m: number } => x !== null);
  if (parsed.length === 0) return null;
  const start = parsed[0];
  let end = parsed[1] ?? { h: Math.min(23, start.h + 3), m: start.m };
  if (end.h * 60 + end.m <= start.h * 60 + start.m) {
    end = { h: Math.min(23, start.h + 3), m: start.m };
  }
  return [start, end];
}

function downloadIcs(inv: Invitation, type: KadType, dressCode?: string) {
  const day = (inv.date || '').replace(/-/g, '');
  if (!day) return;
  const cfg = kadTypeById(type);
  const desc = [inv.time, dressCode ? `Dress code: ${dressCode}` : '', inv.ayat].filter(Boolean).join('\\n');
  const range = parseTimeRange(inv.time || '');
  const timeLines = range
    ? [
        `DTSTART;TZID=Asia/Kuala_Lumpur:${day}T${pad2(range[0].h)}${pad2(range[0].m)}00`,
        `DTEND;TZID=Asia/Kuala_Lumpur:${day}T${pad2(range[1].h)}${pad2(range[1].m)}00`,
      ]
    : [`DTSTART;VALUE=DATE:${day}`];
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WEEV//Event Invitation//EN',
    'BEGIN:VEVENT',
    `UID:weev-kad-${day}@weev.my`,
    ...timeLines,
    `SUMMARY:${cfg.icsTitle(inv)}`,
    `LOCATION:${inv.venue.replace(/,/g, '\\,')}`,
    `DESCRIPTION:${desc}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([lines], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${cfg.icsTitle(inv)}.ics`.toLowerCase().replace(/[^a-z0-9.-]+/g, '-');
  a.click();
  URL.revokeObjectURL(url);
}

/** bespoke WEEV songket weave lattice, gold on malam */
const Songket = () => (
  <svg aria-hidden="true" className="absolute inset-0 w-full h-full opacity-25 pointer-events-none text-emas">
    <defs>
      <pattern id="kad-songket" width="56" height="56" viewBox="0 0 88 88" patternUnits="userSpaceOnUse">
        <path d="M0 22 L44 0 L88 22 L44 44 Z" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
        <path d="M0 66 L44 44 L88 66 L44 88 Z" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
        <path d="M44 14 L50 22 L44 30 L38 22 Z" fill="currentColor" fillOpacity="0.6" />
        <path d="M44 58 L50 66 L44 74 L38 66 Z" fill="currentColor" fillOpacity="0.6" />
        <circle cx="44" cy="44" r="3" fill="none" stroke="currentColor" strokeWidth="1.3" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#kad-songket)" />
  </svg>
);

/** gold floral corner, mirrored into all four corners */
const Corner = ({ className }: { className: string }) => (
  <svg aria-hidden="true" viewBox="0 0 80 80" className={cx('absolute w-20 h-20 pointer-events-none text-emas', className)}>
    <path d="M4 76C4 36 36 4 76 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <path d="M14 76C14 42 42 14 76 14" fill="none" stroke="currentColor" strokeWidth=".8" />
    <circle cx="24" cy="24" r="7" fill="currentColor" fillOpacity=".35" />
    <circle cx="24" cy="24" r="3" fill="currentColor" />
    <path d="M24 10c4 6 4 8 0 14-4-6-4-8 0-14ZM10 24c6-4 8-4 14 0-6 4-8 4-14 0Z" fill="currentColor" fillOpacity=".6" />
  </svg>
);

/** playful confetti sparkles in locked gold + pink for Birthday Pop */
const ConfettiDecor = () => (
  <svg aria-hidden="true" viewBox="0 0 320 72" className="absolute top-0 inset-x-0 w-full h-16 pointer-events-none opacity-85">
    <circle cx="26" cy="20" r="5" fill="#E8B536" />
    <circle cx="294" cy="22" r="5.5" fill="#DB619B" />
    <rect x="62" y="12" width="10" height="4" rx="2" transform="rotate(24 62 12)" fill="#DB619B" />
    <rect x="248" y="14" width="11" height="4" rx="2" transform="rotate(-20 248 14)" fill="#E8B536" />
    <path d="M108 14 L111 7 L114 14 L121 17 L114 20 L111 27 L108 20 L101 17 Z" fill="#E8B536" fillOpacity="0.9" />
    <path d="M210 12 L213 6 L216 12 L222 15 L216 18 L213 24 L210 18 L204 15 Z" fill="#DB619B" fillOpacity="0.9" />
    <circle cx="42" cy="48" r="3" fill="#2E1741" fillOpacity="0.22" />
    <circle cx="278" cy="50" r="3" fill="#2E1741" fillOpacity="0.22" />
  </svg>
);

/** thin line art for cream & blossom templates */
const LineArt = ({ tone = 'text-emas' }: { tone?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 200 24" className={cx('w-[160px] h-[19px] shrink-0', tone)}>
    <path d="M0 12h76M124 12h76" stroke="currentColor" strokeWidth="1" />
    <path d="M100 2l10 10-10 10-10-10Z" fill="none" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="100" cy="12" r="2.5" fill="currentColor" />
  </svg>
);

export function KadCard({
  inv,
  eventType,
  templateOverride,
  dressCode,
}: {
  inv: Invitation;
  eventType?: KadType;
  templateOverride?: KadTemplate;
  dressCode?: string;
}) {
  const { lang, t } = usePrefs();
  const fmtTime = (s: string) => (lang === 'ms' ? s.replace(/\bAM\b/gi, 'pagi').replace(/\bPM\b/gi, 'petang') : s);
  const fmtHosts = (s: string) => (lang === 'ms' ? s.replace(/\bMr\.\s*/g, 'Encik ').replace(/\bMrs\.\s*/g, 'Puan ') : s);
  const meta = getKadMeta();
  const type = eventType ?? meta.eventType ?? 'wedding';
  const cfg = kadTypeById(type);
  const tpl: KadTemplate = templateOverride ?? meta.template ?? inv.template;
  const k = { ...SKIN[tpl], accent: accentCls(tpl, inv.accent ?? DEFAULT_ACCENT[tpl]) };
  const rawDc = dressCode !== undefined ? dressCode : (meta.dressCode !== undefined ? meta.dressCode : (type === 'wedding' ? DEFAULT_DRESS_CODE : ''));
  const dc = rawDc.trim();
  const pillBorder = tpl === 'songket' ? 'border-emas/50' : 'border-current/30';
  const titleText = type === 'wedding' ? `${inv.bride} & ${inv.groom}` : inv.bride;
  const hostLine = (() => {
    const h = fmtHosts(inv.parents.trim());
    if (type === 'wedding') return t('With gratitude, {hosts} joyfully invite you to the wedding of', { hosts: h || t('the family') });
    if (type === 'aqiqah') return t('With gratitude, {hosts} warmly invite you to the aqiqah & feast of', { hosts: h || t('the family') });
    if (type === 'birthday') return t('{hosts} invite you to celebrate the birthday of', { hosts: h || t('We') });
    if (type === 'corporate') return t('{hosts} cordially invites you to', { hosts: h || t('Our team') });
    return t('{hosts} warmly invite you to', { hosts: h || t('We') });
  })();

  return (
    <article aria-label={t(cfg.heading)} className={cx('relative w-full flex flex-col items-center gap-5 p-8 rounded-2xl overflow-hidden text-center', k.card)}>
      {tpl === 'songket' && <Songket />}
      {tpl === 'confetti' && <ConfettiDecor />}
      {tpl === 'emas' && (
        <>
          <Corner className="top-0 left-0" />
          <Corner className="top-0 right-0 -scale-x-100" />
          <Corner className="bottom-0 left-0 -scale-y-100" />
          <Corner className="bottom-0 right-0 -scale-100" />
        </>
      )}
      <div className="relative w-full flex flex-col items-center gap-5">
        {inv.photo && <img src={inv.photo} alt={titleText || t(cfg.heading)} className="w-24 h-24 shrink-0 rounded-full object-cover border-2 border-white/80" />}
        <p className={cx('w-full self-stretch text-xs font-semibold tracking-[.2em] uppercase', k.accent)}>{t(cfg.heading)}</p>
        {tpl === 'krim' ? <LineArt /> : tpl === 'blossom' ? <LineArt tone="text-pink" /> : <div className={cx('w-16 h-px shrink-0', k.rule)} />}
        {inv.ayat && <p className={cx('w-full self-stretch text-sm italic', k.soft)}>{t(inv.ayat)}</p>}
        <p className={cx('w-full self-stretch text-sm', k.soft)}>{hostLine}</p>
        {type === 'wedding' ? (
          <h2 className={cx('w-full self-stretch font-kad font-semibold', nameSize(titleText), k.ink)}>
            {inv.bride || t('Bride')}
            <span className={cx('block text-lg', k.accent)}>&amp;</span>
            {inv.groom || t('Groom')}
          </h2>
        ) : (
          <div className="w-full self-stretch flex flex-col items-center gap-1">
            <h2 className={cx('w-full font-kad font-semibold', nameSize(inv.bride), k.ink)}>
              {inv.bride || t(cfg.primaryLabel)}
            </h2>
            {inv.groom && <p className={cx('w-full text-sm font-semibold', k.accent)}>{inv.groom}</p>}
          </div>
        )}
        <div className={cx('w-16 h-px shrink-0', k.rule)} />
        <div className="w-full self-stretch flex flex-col gap-1">
          <p className={cx('w-full text-base font-semibold num', k.ink)}>{inv.date ? fmtDate(inv.date, true) : t('Date')}</p>
          <p className={cx('w-full text-sm num', k.soft)}>{fmtTime(inv.time)}</p>
          {dc && <p className={cx('w-full text-xs font-semibold pt-1', k.accent)}>{t('Dress code: {code}', { code: t(dc) })}</p>}
        </div>
        <div className="w-full self-stretch flex flex-col items-center gap-2.5">
          <p className={cx('w-full text-sm font-medium', k.ink)}>{inv.venue}</p>
          <div className="w-full flex flex-row flex-wrap items-center justify-center gap-2">
            {inv.venue && (
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(inv.venue)}`} target="_blank" rel="noreferrer" className={cx('inline-flex flex-row items-center gap-1.5 min-h-11 px-3.5 rounded-full text-xs font-semibold w-fit border', PRESS, k.accent, pillBorder)}>
                <MapPin className="w-3.5 h-3.5 shrink-0" />{t('Google Maps')}
              </a>
            )}
            {inv.venue && (
              <a href={`https://waze.com/ul?q=${encodeURIComponent(inv.venue)}&navigate=yes`} target="_blank" rel="noreferrer" className={cx('inline-flex flex-row items-center gap-1.5 min-h-11 px-3.5 rounded-full text-xs font-semibold w-fit border', PRESS, k.accent, pillBorder)}>
                <Navigation className="w-3.5 h-3.5 shrink-0" />{t('Waze')}
              </a>
            )}
            {inv.date && (
              <button type="button" onClick={() => downloadIcs(inv, type, dc)} className={cx('inline-flex flex-row items-center gap-1.5 min-h-11 px-3.5 rounded-full text-xs font-semibold w-fit border', PRESS, k.accent, pillBorder)}>
                <CalendarPlus className="w-3.5 h-3.5 shrink-0" />{t('Add to calendar')}
              </button>
            )}
          </div>
        </div>
        {inv.aturcara.length > 0 && (
          <div className="w-full self-stretch flex flex-col gap-2">
            <p className={cx('w-full text-xs font-semibold tracking-[.15em] uppercase', k.accent)}>{t('Itinerary')}</p>
            {inv.aturcara.map((a, i) => (
              <div key={i} className="w-full flex flex-row items-center gap-3 text-sm">
                <span className={cx('w-fit min-w-[84px] shrink-0 text-right whitespace-nowrap num', k.soft)}>{fmtTime(a.time)}</span>
                <span className={cx('flex-1 min-w-0 text-left', k.ink)}>{t(a.item)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
