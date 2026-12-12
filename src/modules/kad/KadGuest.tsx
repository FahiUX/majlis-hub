import { useState, type FormEvent } from 'react';
import { CalendarCheck, Clock, Lock, MapPin, Minus, PartyPopper, Plus } from 'lucide-react';
import { Button, cx, fmtDate } from '../../components/ui';
import { TODAY, useStore } from '../../store';
import { nav, useRoute } from '../../router';
import { KadCard, getKadMeta, inferKadType, kadTypeById } from './KadCard';

/** Malaysian mobile: 01x-xxxxxxx (spaces/dashes/+60 allowed) */
const validPhone = (p: string) => /^(\+?60|0)1\d{8,9}$/.test(p.replace(/[\s-]/g, ''));
const rsvpKeyOf = (bride: string, groom: string, date: string) => `weev.kad.myRsvp:${bride.trim()}|${groom.trim()}|${date.trim()}`;
interface SavedRsvp { id: string; name: string; phone: string; attending: boolean; count: number; message: string }
const loadSaved = (key: string): SavedRsvp | null => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };

export default function KadGuest() {
  const { s, set } = useStore();
  const r = useRoute();
  const inv = s.invitation;
  const eventType = getKadMeta().eventType ?? inferKadType(s.event?.type);
  const cfg = kadTypeById(eventType);
  const rsvpKey = rsvpKeyOf(inv.bride, inv.groom, inv.date);
  const closed = r.q.get('closed') === '1' || !inv.rsvpClose || TODAY > inv.rsvpClose;
  const [saved, setSaved] = useState<SavedRsvp | null>(() => loadSaved(rsvpKey));
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(() => saved?.name ?? '');
  const [phone, setPhone] = useState(() => saved?.phone ?? '');
  const [attending, setAttending] = useState(() => saved?.attending ?? true);
  const [count, setCount] = useState(() => (saved?.count && saved.count > 0 ? saved.count : 1));
  const [message, setMessage] = useState(() => saved?.message ?? '');
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState<null | { attending: boolean; count: number }>(null);

  const nameErr = tried && !name.trim() ? 'Please enter your name' : '';
  const phoneErr = tried && phone.trim() && !validPhone(phone) ? 'Invalid phone number (e.g. 012-345 6789)' : '';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!name.trim() || (phone.trim() && !validPhone(phone))) return;
    const n = attending ? count : 0;
    const id = saved?.id ?? 'r' + Date.now();
    const next: SavedRsvp = { id, name: name.trim(), phone: phone.trim(), attending, count: n, message: message.trim() };
    set(st => ({
      rsvps: st.rsvps.some(x => x.id === id)
        ? st.rsvps.map(x => (x.id === id ? { ...next, at: TODAY } : x))
        : [...st.rsvps, { ...next, at: TODAY }],
    }));
    try { localStorage.setItem(rsvpKey, JSON.stringify(next)); } catch { /* private mode */ }
    setSaved(next);
    setEditing(false);
    setDone({ attending, count: n });
  };

  const field = (err?: string) => cx('w-full px-3.5 py-3 leading-5 rounded-[10px] bg-surface text-[15px] field', err && '!border-bahaya');

  return (
    <div className="w-full flex flex-col gap-5 p-4">
      <h1 className="sr-only">{cfg.heading} for {inv.bride}{eventType === 'wedding' && inv.groom ? ` & ${inv.groom}` : ''}</h1>
      <KadCard inv={inv} eventType={eventType} />

      {done ? (
        <section role="status" className="w-full flex flex-col items-center gap-4 p-6 rounded-2xl bg-surface shadow-card text-center">
          <span className="w-14 h-14 shrink-0 rounded-full bg-emas-50 text-emas-teks flex items-center justify-center"><PartyPopper className="w-7 h-7 shrink-0" /></span>
          <h2 className="w-full text-xl font-semibold">{done.attending ? 'Thank you! See you there' : 'Thank you for your response'}</h2>
          <p className="w-full text-sm text-body">{done.attending ? `We've noted ${done.count} ${done.count === 1 ? 'guest' : 'guests'} attending.` : 'Your warm wishes mean a lot to us.'}</p>
          {done.attending && (
            <div className="w-full flex flex-col gap-2 p-4 rounded-xl bg-sunk text-left text-sm">
              <span className="w-full flex flex-row items-center gap-2"><CalendarCheck className="w-4 h-4 shrink-0 text-hijau" /><span className="flex-1 min-w-0 font-semibold num">{fmtDate(inv.date, true)}</span></span>
              <span className="w-full flex flex-row items-center gap-2"><Clock className="w-4 h-4 shrink-0 text-hijau" /><span className="flex-1 min-w-0">{inv.time}</span></span>
              <span className="w-full flex flex-row items-center gap-2"><MapPin className="w-4 h-4 shrink-0 text-hijau" /><span className="flex-1 min-w-0">{inv.venue}</span></span>
            </div>
          )}
          <div className="w-full flex flex-col items-center gap-2 pt-1">
            {!closed && <Button variant="ghost" onClick={() => { setDone(null); setEditing(true); }}>Change answer</Button>}
            <button type="button" onClick={() => nav('/inspirasi')} className="min-h-11 px-3 text-sm font-medium text-muted hover:text-hijau">
              Planning your own event? <span className="font-semibold text-hijau">See inspiration →</span>
            </button>
          </div>
        </section>
      ) : saved && !editing ? (
        <section role="status" className="w-full flex flex-col items-center gap-3 p-6 rounded-2xl bg-surface shadow-card text-center">
          <span className="w-12 h-12 shrink-0 rounded-full bg-emas-50 text-emas-teks flex items-center justify-center"><PartyPopper className="w-6 h-6 shrink-0" /></span>
          <h2 className="w-full text-lg font-semibold">You&apos;ve responded</h2>
          <p className="w-full text-sm text-body">
            {saved.attending ? `${saved.name} · Attending (${saved.count} ${saved.count === 1 ? 'guest' : 'guests'})` : `${saved.name} · Not attending`}
          </p>
          {!closed && <Button variant="secondary" onClick={() => setEditing(true)}>Change answer</Button>}
          <button type="button" onClick={() => nav('/inspirasi')} className="min-h-11 px-3 text-sm font-medium text-muted hover:text-hijau">
            Planning your own event? <span className="font-semibold text-hijau">See inspiration →</span>
          </button>
        </section>
      ) : closed ? (
        <section className="w-full flex flex-col items-center gap-3 p-6 rounded-2xl bg-surface shadow-card text-center">
          <span className="w-12 h-12 shrink-0 rounded-full bg-sunk text-muted flex items-center justify-center"><Lock className="w-6 h-6 shrink-0" /></span>
          <h2 className="w-full text-lg font-semibold">RSVP is closed</h2>
          <p className="w-full text-sm text-body">RSVP closed on {fmtDate(inv.rsvpClose)}. Please contact the family directly.</p>
        </section>
      ) : (
        <form onSubmit={submit} noValidate className="w-full flex flex-col gap-4 p-5 rounded-2xl bg-surface shadow-card">
          <div className="w-full flex flex-col gap-1">
            <h2 className="w-full text-lg font-semibold">Confirm attendance</h2>
            <p className="w-full text-sm text-muted">Please respond by {fmtDate(inv.rsvpClose)}</p>
          </div>
          <label className="w-full flex flex-col gap-1.5">
            <span className="w-full text-[13px] font-semibold">Name</span>
            <input value={name} onChange={e => setName(e.target.value)} aria-invalid={!!nameErr || undefined} className={field(nameErr)} />
            {nameErr && <span role="alert" className="w-full text-xs font-medium text-bahaya">{nameErr}</span>}
          </label>
          <label className="w-full flex flex-col gap-1.5">
            <span className="w-full text-[13px] font-semibold">Phone number (optional)</span>
            <input type="tel" inputMode="tel" placeholder="012-345 6789" value={phone} onChange={e => setPhone(e.target.value)} aria-invalid={!!phoneErr || undefined} className={field(phoneErr)} />
            {phoneErr && <span role="alert" className="w-full text-xs font-medium text-bahaya">{phoneErr}</span>}
          </label>
          <div role="radiogroup" aria-label="Attendance" className="w-full flex flex-row gap-1 p-1 rounded-xl bg-sunk">
            {[true, false].map(v => (
              <button type="button" key={String(v)} role="radio" aria-checked={attending === v} onClick={() => setAttending(v)}
                className={cx('flex-1 min-w-0 min-h-11 px-3 py-2.5 rounded-[10px] text-sm font-semibold', attending === v ? 'border-2 border-hijau bg-pucuk-50 text-hijau' : 'text-body')}>
                {v ? 'Attending' : 'Not attending'}
              </button>
            ))}
          </div>
          {attending && (
            <div className="w-full flex flex-row items-center gap-3">
              <span className="flex-1 min-w-0 text-[13px] font-semibold">Number of guests</span>
              <button type="button" aria-label="Decrease" disabled={count <= 1} onClick={() => setCount(c => c - 1)} className="w-11 h-11 shrink-0 rounded-full border border-line2 flex items-center justify-center disabled:opacity-40"><Minus className="w-4 h-4 shrink-0" /></button>
              <span aria-live="polite" className="w-8 shrink-0 text-center text-lg font-semibold num">{count}</span>
              <button type="button" aria-label="Increase" disabled={count >= 10} onClick={() => setCount(c => c + 1)} className="w-11 h-11 shrink-0 rounded-full border border-line2 flex items-center justify-center disabled:opacity-40"><Plus className="w-4 h-4 shrink-0" /></button>
            </div>
          )}
          <label className="w-full flex flex-col gap-1.5">
            <span className="w-full text-[13px] font-semibold">{eventType === 'wedding' ? 'Wishes for the couple (optional)' : 'Message for the host (optional)'}</span>
            <textarea rows={3} value={message} onChange={e => setMessage(e.target.value)} className={field()} />
          </label>
          <div className="w-full flex flex-row"><Button block type="submit">Submit RSVP</Button></div>
        </form>
      )}
    </div>
  );
}
