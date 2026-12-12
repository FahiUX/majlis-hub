import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Check, Eye, Plus, Send, Trash2, TriangleAlert, Users } from 'lucide-react';
import { Button, Chip, Divider, PRESS, TopBar, cx, fmtDate } from '../../components/ui';
import { TODAY, useStore } from '../../store';
import { useT } from '../../prefs';
import { nav } from '../../router';
import type { Invitation } from '../../data/types';
import {
  ACCENTS,
  DEFAULT_DRESS_CODE,
  KAD_TYPES,
  KadCard,
  PHOTOS,
  TEMPLATES,
  getKadMeta,
  inferKadType,
  isDefaultGreeting,
  kadTypeById,
  setKadMeta,
  type KadTemplate,
  type KadType,
} from './KadCard';
import { KadShare } from './KadShare';

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="w-full flex flex-col gap-1.5">
      <span className="w-full text-[13px] font-semibold">{label}</span>
      {children}
      {error && <span role="alert" className="w-full text-xs font-medium text-bahaya">{error}</span>}
    </label>
  );
}
const inputCls = (err?: boolean) => cx('px-3.5 py-3 leading-5 rounded-[10px] bg-surface text-[15px] field', err && '!border-bahaya');
const Input = ({ err, ...p }: InputHTMLAttributes<HTMLInputElement> & { err?: boolean }) => <input {...p} aria-invalid={err || undefined} className={cx(inputCls(err), 'w-full')} />;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="w-full flex flex-col gap-4 p-5 rounded-2xl bg-surface shadow-card">
      <h2 className="w-full font-display text-base font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export default function KadEditor() {
  const { s, set } = useStore();
  const t = useT();
  const inv = s.invitation;
  // stable keys for editable aturcara rows, so deleting a middle row keeps focus on the right input
  const ids = useRef<number[]>(inv.aturcara.map((_, i) => i));
  const nextId = useRef(inv.aturcara.length);
  const [tried, setTried] = useState(false);
  const [share, setShare] = useState(false);
  const initMeta = getKadMeta();
  const initType = initMeta.eventType ?? inferKadType(s.event?.type);
  const [eventType, setEventType] = useState<KadType>(initType);
  const [tpl, setTpl] = useState<KadTemplate>(() => initMeta.template ?? inv.template);
  const [dressCode, setDc] = useState(() => (initMeta.dressCode !== undefined ? initMeta.dressCode : (initType === 'wedding' ? DEFAULT_DRESS_CODE : '')));
  const [savedAt, setSavedAt] = useState(false);
  const saveTimer = useRef<number | undefined>(undefined);
  const preview = useRef<HTMLDivElement>(null);
  const cfg = kadTypeById(eventType);
  const markSaved = () => {
    setSavedAt(true);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => setSavedAt(false), 2000);
  };
  useEffect(() => () => window.clearTimeout(saveTimer.current), []);
  const up = (p: Partial<Invitation>) => { set(st => ({ invitation: { ...st.invitation, ...p } })); markSaved(); };
  const upDress = (v: string) => { setDc(v); setKadMeta({ dressCode: v }); markSaved(); };
  const pickTemplate = (nextTpl: KadTemplate) => {
    setTpl(nextTpl);
    setKadMeta({ template: nextTpl });
    if (nextTpl === 'songket' || nextTpl === 'krim' || nextTpl === 'moden' || nextTpl === 'emas') {
      up({ template: nextTpl });
    } else {
      markSaved();
    }
  };
  const pickType = (nextType: KadType) => {
    const nextCfg = kadTypeById(nextType);
    setEventType(nextType);
    setTpl(nextCfg.defaultTemplate);
    setKadMeta({ eventType: nextType, template: nextCfg.defaultTemplate });
    const patch: Partial<Invitation> = {};
    if (!inv.ayat.trim() || isDefaultGreeting(inv.ayat)) patch.ayat = nextCfg.defaultGreeting;
    if (nextCfg.defaultTemplate === 'songket' || nextCfg.defaultTemplate === 'krim' || nextCfg.defaultTemplate === 'moden' || nextCfg.defaultTemplate === 'emas') {
      patch.template = nextCfg.defaultTemplate;
    }
    if (Object.keys(patch).length) up(patch); else markSaved();
  };

  // pre-fill empty fields from the My Majlis event
  useEffect(() => {
    if (s.event && (!inv.date || !inv.venue)) up({ date: inv.date || s.event.date, venue: inv.venue || s.event.place });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // the kad must agree with My Majlis: date exactly; venue must at least name the event's town (a dewan name is more specific)
  const town = s.event?.place.split(',')[0].trim().toLowerCase() ?? '';
  const dateOff = !!s.event && !!inv.date && inv.date !== s.event.date;
  const placeOff = !!s.event && !!inv.venue && !!town && !inv.venue.toLowerCase().includes(town);
  const syncEvent = () => s.event && up({ date: s.event.date, ...(placeOff ? { venue: s.event.place } : {}) });

  const required: (keyof Invitation)[] = cfg.secondaryRequired ? ['bride', 'groom', 'date', 'venue'] : ['bride', 'date', 'venue'];
  const missing = required.filter(k => !String(inv[k]).trim());
  const rsvpCloseErr = (() => {
    if (!inv.rsvpClose.trim()) return t('Required');
    if (inv.rsvpClose < TODAY) return t('Close date must be today or later');
    if (inv.date && inv.rsvpClose > inv.date) return t('Close date must be on or before the event date');
    return undefined;
  })();
  const err = (k: keyof Invitation) => (tried && missing.includes(k) ? t('Required') : undefined);
  const closeErr = tried ? rsvpCloseErr : undefined;
  const issueCount = missing.length + (rsvpCloseErr ? 1 : 0);
  const onShare = () => { setTried(true); if (issueCount === 0) setShare(true); };
  const setRow = (i: number, p: Partial<Invitation['aturcara'][number]>) => up({ aturcara: inv.aturcara.map((a, j) => (j === i ? { ...a, ...p } : a)) });

  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Digital Kad')} fallback="/majlis" right={
        <div className="w-fit shrink-0 flex flex-row items-center gap-1">
          <span role="status" aria-live="polite" className={cx('text-xs font-semibold text-muted transition-opacity', savedAt ? 'opacity-100' : 'opacity-0')}>{t('Saved')}</span>
          <button onClick={() => nav('/kad/rsvp')} className={cx('inline-flex flex-row items-center gap-1.5 min-h-11 px-3 py-2 rounded-full text-sm font-semibold text-hijau hover:bg-sunk w-fit shrink-0', PRESS)}>
            <Users className="w-4 h-4 shrink-0" />{t('RSVP ({count})', { count: s.rsvps.length })}
          </button>
        </div>
      } />
      <div className="w-full flex flex-col gap-5 p-4">
        {s.event && (dateOff || placeOff) && (
          <div role="status" className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-amaran-50 border border-amaran/30">
            <div className="w-full flex flex-row items-start gap-2">
              <TriangleAlert className="w-5 h-5 shrink-0 text-amaran" />
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <p className="w-full text-sm font-semibold text-amaran">
                  {dateOff && placeOff ? t('Date and venue on your card differ from your event') : dateOff ? t('Date on your card differs from your event') : t('Venue on your card differs from your event')}
                </p>
                <p className="w-full text-sm text-body">{t('My Event: {date} · {place}', { date: fmtDate(s.event.date, true), place: s.event.place })}</p>
              </div>
            </div>
            <Button variant="secondary" onClick={syncEvent}>{t('Sync with event')}</Button>
          </div>
        )}
        <div className="w-full flex flex-col gap-2">
          <h2 className="w-full text-base font-semibold">{t('Event type')}</h2>
          <div role="radiogroup" aria-label={t('Event type')} className="w-full flex flex-row flex-wrap gap-2 py-1">
            {KAD_TYPES.map(kt => (
              <Chip key={kt.id} on={eventType === kt.id} className="min-h-11" onClick={() => pickType(kt.id)}>{t(kt.label)}</Chip>
            ))}
          </div>
        </div>

        <div className="w-full flex flex-col gap-3">
          <h2 className="w-full text-base font-semibold">{t('Choose template')}</h2>
          <div role="radiogroup" aria-label={t('Card templates')} className="w-full flex flex-row gap-2 overflow-x-auto">
            {TEMPLATES.map(tp => {
              const on = tpl === tp.id;
              const dark = tp.id === 'songket';
              return (
                <button key={tp.id} role="radio" aria-checked={on} onClick={() => pickTemplate(tp.id)}
                  className={cx('flex flex-col items-center gap-2 p-2 rounded-xl border-2 w-[96px] shrink-0', PRESS, on ? 'border-hijau bg-pucuk-50' : 'border-line bg-surface hover:bg-sunk/40')}>
                  <span className={cx('relative w-full h-[72px] shrink-0 rounded-xl flex flex-col items-center justify-center gap-1.5 px-3 overflow-hidden', {
                    songket: 'bg-malam',
                    krim: 'bg-kertas border border-emas/45',
                    moden: 'bg-surface border border-line2',
                    emas: 'bg-emas-50 border border-emas/35',
                    confetti: 'bg-kertas border border-pink/40',
                    blossom: 'bg-pink-50 border border-pink/30',
                  }[tp.id])}>
                    <span className={cx('w-6 h-0.5 rounded-full', tp.id === 'confetti' || tp.id === 'blossom' ? 'bg-pink' : dark ? 'bg-emas/80' : 'bg-emas')} />
                    <span className={cx('w-10 h-1.5 rounded-full', dark ? 'bg-white/85' : 'bg-ink/75')} />
                    <span className={cx('w-7 h-1 rounded-full', dark ? 'bg-white/40' : 'bg-muted/45')} />
                    {on && <span className="absolute top-1.5 right-1.5 w-5 h-5 shrink-0 rounded-full bg-hijau text-white flex items-center justify-center"><Check className="w-3 h-3 shrink-0" strokeWidth={3} /></span>}
                  </span>
                  <span className="w-full text-xs font-semibold text-ink text-center leading-tight">{t(tp.name)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div ref={preview} className="w-full flex flex-col gap-3 scroll-mt-16">
          <h2 className="w-full text-base font-semibold">{t('Preview')}</h2>
          <KadCard inv={inv} eventType={eventType} templateOverride={tpl} dressCode={dressCode} />
        </div>

        {tried && issueCount > 0 && (
          <p role="alert" className="w-full px-4 py-3 rounded-xl bg-bahaya-50 text-sm font-medium text-bahaya">
            {issueCount === 1 ? t('Fix 1 field before sharing.') : t('Fix {count} fields before sharing.', { count: issueCount })}
          </p>
        )}

        <Section title={eventType === 'wedding' ? t('Couple') : t(cfg.label)}>
          <Field label={t(cfg.primaryLabel)} error={err('bride')}><Input value={inv.bride} placeholder={t(cfg.primaryPlaceholder)} err={!!err('bride')} onChange={e => up({ bride: e.target.value })} /></Field>
          <Field label={t(cfg.secondaryLabel)} error={err('groom')}><Input value={inv.groom} placeholder={t(cfg.secondaryPlaceholder)} err={!!err('groom')} onChange={e => up({ groom: e.target.value })} /></Field>
        </Section>
        <Section title={t('Photo & colours')}>
          <div className="w-full flex flex-col gap-2">
            <span className="w-full text-[13px] font-semibold">{t('Couple photo')}</span>
            <div role="radiogroup" aria-label={t('Couple photo')} className="w-full flex flex-row gap-2">
              {PHOTOS.map(p => {
                const on = (inv.photo ?? '') === p.src;
                return (
                  <button key={p.name} role="radio" aria-checked={on} onClick={() => up({ photo: p.src })}
                    className={cx('flex-1 min-w-0 flex flex-col items-center gap-1.5 p-2 rounded-xl border-2', on ? 'border-hijau bg-pucuk-50' : 'border-line bg-surface')}>
                    {p.src ? <img src={p.src} alt="" className="w-14 h-14 shrink-0 rounded-full object-cover" /> : <span className="w-14 h-14 shrink-0 rounded-full bg-kertas border border-line" />}
                    <span className="w-full text-xs font-semibold text-center">{t(p.name)}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="w-full flex flex-col gap-2">
            <span className="w-full text-[13px] font-semibold">{t('Accent colour')}</span>
            <div role="radiogroup" aria-label={t('Accent colour')} className="w-full flex flex-row gap-2">
              {ACCENTS.map(a => {
                const on = inv.accent === a.id;
                return (
                  <button key={a.id} role="radio" aria-checked={on} onClick={() => up({ accent: a.id })}
                    className={cx('inline-flex flex-row items-center gap-2 min-h-11 px-3.5 py-2 leading-5 rounded-full border text-sm font-medium w-fit shrink-0', PRESS, on ? 'bg-pucuk-100 border-hijau text-hijau' : 'bg-surface border-line text-ink')}>
                    <span className={cx('w-4 h-4 shrink-0 rounded-full', a.swatch)} />{t(a.name)}
                  </button>
                );
              })}
            </div>
          </div>
        </Section>
        <Section title={t('Hosts')}>
          <Field label={t(cfg.hostLabel)}><Input value={inv.parents} onChange={e => up({ parents: e.target.value })} /></Field>
        </Section>
        <Section title={t('Date & time')}>
          <Field label={t('Event date')} error={err('date')}><Input type="date" value={inv.date} err={!!err('date')} onChange={e => up({ date: e.target.value })} /></Field>
          <Field label={t('Time')}><Input value={inv.time} onChange={e => up({ time: e.target.value })} /></Field>
          <Field label={t('Dress code (optional)')}>
            <Input value={dressCode} placeholder={t('e.g. Traditional / Pastel')} onChange={e => upDress(e.target.value)} />
            {!dressCode.trim() && <span className="w-full text-xs text-muted">{t('Guests often ask what to wear')}</span>}
          </Field>
        </Section>
        <Section title={t('Venue')}>
          <Field label={t('Venue address')} error={err('venue')}><Input value={inv.venue} err={!!err('venue')} onChange={e => up({ venue: e.target.value })} /></Field>
          <Field label={t('Map link (Google Maps / Waze)')}><Input type="url" value={inv.mapUrl} onChange={e => up({ mapUrl: e.target.value })} /></Field>
        </Section>
        <Section title={t('Opening quote / blessing')}>
          <textarea aria-label={t('Opening quote or blessing')} rows={3} value={inv.ayat} onChange={e => up({ ayat: e.target.value })} className={cx(inputCls(), 'w-full')} />
        </Section>
        <Section title={t('Itinerary')}>
          {inv.aturcara.map((a, i) => (
            <div key={ids.current[i]} className="w-full flex flex-row items-center gap-2">
              <input aria-label={t('Itinerary time {n}', { n: i + 1 })} value={a.time} onChange={e => setRow(i, { time: e.target.value })} className={cx(inputCls(), 'w-[104px] shrink-0')} />
              <input aria-label={t('Itinerary item {n}', { n: i + 1 })} value={a.item} onChange={e => setRow(i, { item: e.target.value })} className={cx(inputCls(), 'flex-1 min-w-0')} />
              <button aria-label={t('Remove item {n}', { n: i + 1 })} onClick={() => { ids.current.splice(i, 1); up({ aturcara: inv.aturcara.filter((_, j) => j !== i) }); }} className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-muted hover:bg-bahaya-50 hover:text-bahaya">
                <Trash2 className="w-5 h-5 shrink-0" />
              </button>
            </div>
          ))}
          <Divider />
          <Button variant="ghost" onClick={() => { ids.current.push(nextId.current++); up({ aturcara: [...inv.aturcara, { time: '', item: '' }] }); }}><Plus className="w-4 h-4 shrink-0" />{t('Add item')}</Button>
        </Section>
        <Section title={t('RSVP')}>
          <Field label={t('Close RSVP on')} error={closeErr}><Input type="date" min={TODAY} max={inv.date || undefined} value={inv.rsvpClose} err={!!closeErr} onChange={e => up({ rsvpClose: e.target.value })} /></Field>
        </Section>
      </div>

      <div className="sticky bottom-0 z-10 w-full flex flex-row gap-3 p-4 bg-surface shadow-float">
        <Button variant="secondary" onClick={() => preview.current?.scrollIntoView({ behavior: 'smooth' })}><Eye className="w-5 h-5 shrink-0" />{t('Preview')}</Button>
        <Button block onClick={onShare}><Send className="w-5 h-5 shrink-0" />{t('Share card')}</Button>
      </div>
      <KadShare open={share} onClose={() => setShare(false)} />
    </div>
  );
}
