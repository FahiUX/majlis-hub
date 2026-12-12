import { useEffect, useState } from 'react';
import { AlertCircle, CalendarHeart, Loader2, MapPin, Minus, Plus, TriangleAlert, Truck, Users } from 'lucide-react';
import { addDays, useStore, TODAY } from '../../store';
import { nav } from '../../router';
import type { Booking, Vendor } from '../../data/types';
import { Button, Chip, Sheet, TempaPose, cx, fmtDate, rm } from '../../components/ui';
import { catById, kmFrom, vendorById } from '../../data/mock';
import { ME_VENDOR } from '../../data/wave2';
import { BOOKING_FEE_PCT, DEAD, OPEN, bookingFee, effective } from '../booking/money';

/** 3 nearest free dates around a taken one */
const nearFree = (v: Vendor, d: string) => {
  const out: string[] = [];
  for (let i = 1; out.length < 3 && i < 30; i++) for (const n of [i, -i]) {
    const c = addDays(d, n);
    if (c > TODAY && !v.busy.includes(c) && out.length < 3) out.push(c);
  }
  return out.sort();
};

export default function BookSheet({ v, open, initialPkg, onClose }: { v: Vendor; open: boolean; initialPkg?: string; onClose: () => void }) {
  const { s, set } = useStore();
  const [pkgId, setPkg] = useState(initialPkg ?? v.packages[0].id);
  const [date, setDate] = useState(s.event?.date ?? '2027-02-14');
  const [note, setNote] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const [ack, setAck] = useState(false);
  const [pax, setPax] = useState(s.event?.pax ?? 300);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setPkg(initialPkg ?? v.packages[0].id); setDone(null); setAck(false); setBusy(false); } }, [open, initialPkg, v]);

  const pkg = v.packages.find(p => p.id === pkgId) ?? v.packages[0];
  const distKm = kmFrom(v, s.event?.place);
  const eventPlace = (s.event?.place ?? '').toLowerCase();
  const coveredAreas = v.id === ME_VENDOR ? (s.listing.coverageAreas ?? [v.state]) : [v.state, 'Selangor', 'WP Kuala Lumpur'];
  const inCoverage = !eventPlace || coveredAreas.some(a => eventPlace.includes(a.toLowerCase().replace('wp ', ''))) || distKm <= 35;
  const outOfAreaFee = inCoverage ? 0 : (v.id === ME_VENDOR ? (s.listing.outOfAreaFee ?? 150) : 150);
  const grandTotal = pkg.price + outOfAreaFee;

  const taken = v.busy.includes(date);
  const past = date <= TODAY;
  const dup = s.bookings.some(b => b.vendorId === v.id && b.date === date && !DEAD.includes(effective(b)));
  // another vendor in the same category on the same date: warn, don't block (PM audit gap #2)
  const rival = s.bookings.find(b => b.vendorId !== v.id && b.date === date && OPEN.includes(effective(b)) && vendorById(b.vendorId)?.cat === v.cat);
  const err = past ? 'This date has already passed. Please choose an upcoming date.' : taken ? `${v.name} is already booked on ${fmtDate(date)}.` : dup ? 'You have already sent a request to this vendor for the same date.' : null;

  const overCap = pax > v.capacity;
  const submit = () => {
    if (err || (rival && !ack) || busy) return;
    setBusy(true);
    // simulated send so the spinner state is visible (C-4.0 Loading)
    window.setTimeout(() => {
      const id = 'B-' + Math.floor(1000 + Math.random() * 9000);
      // ponytail: Booking has no pax field yet, so pax rides in the note; add Booking.pax when the backend lands
      const b: Booking = {
        id,
        vendorId: v.id,
        packageId: pkg.id,
        date,
        total: grandTotal,
        note: [`${pax} guests`, outOfAreaFee > 0 ? `Includes out-of-area fee ${rm(outOfAreaFee)}` : '', note.trim()].filter(Boolean).join(' · '),
        status: 'requested',
        createdAt: TODAY,
        payments: [],
      };
      set(p => ({ bookings: [b, ...p.bookings] }));
      setBusy(false);
      setDone(id);
    }, 800);
  };

  if (done) return (
    <Sheet open={open} onClose={onClose} title="Request sent"
      footer={<><Button variant="secondary" block onClick={onClose}>Close</Button><Button block onClick={() => nav(`/tempahan/${done}`)}>View booking</Button></>}>
      <div className="w-full flex flex-col items-center gap-3 text-center">
        <TempaPose pose="thumbs-up" size="lg" />
        <p className="w-full text-base font-semibold">{v.name} usually replies within {v.reply}</p>
        <p className="w-full text-sm text-body">Once the vendor accepts, you have 30 days to pay the WEEV booking fee and lock in {fmtDate(date)}. The deposit and the rest are paid straight to the vendor.</p>
      </div>
    </Sheet>
  );

  return (
    <Sheet open={open} onClose={onClose} title="Send booking request"
      footer={<>
        <div className="flex-1 min-w-0 flex flex-col">
          <span className="w-full text-xs text-muted">{outOfAreaFee > 0 ? `Includes out-of-area fee ${rm(outOfAreaFee)}` : 'Estimated total'}</span>
          <span className="w-full text-lg font-bold num">{rm(grandTotal)}</span>
          <span className="w-full text-xs font-semibold text-hijau">No payment now</span>
        </div>
        <Button onClick={submit} disabled={!!err || (!!rival && !ack) || busy}>{busy ? <><Loader2 className="w-4 h-4 shrink-0 animate-spin" />Sending…</> : err ? 'Pick another date' : rival && !ack ? 'Tick the box to continue' : 'Send request'}</Button>
      </>}>
      <div className="w-full flex flex-col gap-3 p-4 rounded-xl bg-sunk">
        <span className="w-full flex flex-row items-center gap-2 text-sm font-semibold"><CalendarHeart className="w-4 h-4 shrink-0 text-hijau" /><span className="flex-1 min-w-0">{s.event?.name ?? 'Your event'}</span></span>
        <span className="w-full flex flex-row items-center gap-2 text-sm text-body"><MapPin className="w-4 h-4 shrink-0 text-hijau" /><span className="flex-1 min-w-0">{s.event?.place ?? 'Location not set'}</span></span>
        <div className="w-full flex flex-row items-center gap-3">
          <Users className="w-4 h-4 shrink-0 text-hijau" />
          <span id="pax-l" className="flex-1 min-w-0 text-sm text-body">Number of guests</span>
          <div role="group" aria-labelledby="pax-l" className="w-fit flex flex-row items-center gap-1">
            <button type="button" aria-label="Decrease guests" onClick={() => setPax(n => Math.max(10, n - 50))} className="w-11 h-11 shrink-0 rounded-full bg-surface border border-line2 flex items-center justify-center"><Minus className="w-4 h-4 shrink-0" /></button>
            <input type="number" inputMode="numeric" aria-label="Number of guests" min={10} max={5000} value={pax || ''}
              onChange={e => setPax(Math.max(0, Math.min(5000, Number(e.target.value) || 0)))} onBlur={() => setPax(n => Math.max(10, n))}
              className="w-[72px] h-11 shrink-0 px-1 rounded-[10px] bg-surface text-center text-base font-bold num field [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
            <button type="button" aria-label="Increase guests" onClick={() => setPax(n => n + 50)} className="w-11 h-11 shrink-0 rounded-full bg-surface border border-line2 flex items-center justify-center"><Plus className="w-4 h-4 shrink-0" /></button>
          </div>
        </div>
        {overCap && <span role="alert" className="w-full flex flex-row items-center gap-1.5 text-sm text-amaran"><TriangleAlert className="w-4 h-4 shrink-0" /><span className="flex-1 min-w-0">{v.name} typically accommodates up to {v.capacity} guests. Check with the vendor first or lower the guest count.</span></span>}
        {outOfAreaFee > 0 && (
          <span className="w-full flex flex-row items-center gap-1.5 text-sm text-hijau">
            <Truck className="w-4 h-4 shrink-0" />
            <span className="flex-1 min-w-0">Outside main coverage area ({distKm} km) · <b>Flat fee of {rm(outOfAreaFee)}</b> added transparently.</span>
          </span>
        )}
      </div>
      <div role="radiogroup" aria-labelledby="pkg-l" className="w-full flex flex-col gap-2">
        <span id="pkg-l" className="w-full text-[13px] font-semibold">Package</span>
        {v.packages.map(p => (
          <label key={p.id} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-xl border cursor-pointer', p.id === pkgId ? 'border-2 border-hijau bg-pucuk-50' : 'border-line bg-surface')}>
            <input type="radio" name="pkg" checked={p.id === pkgId} onChange={() => setPkg(p.id)} className="w-5 h-5 shrink-0 accent-hijau" />
            <span className="flex-1 min-w-0 text-sm font-semibold">{p.name}</span>
            <span className="w-fit text-sm font-bold num">{rm(p.price)}</span>
          </label>
        ))}
      </div>
      <p className="w-full -mt-1 text-sm text-body num">After {v.name} accepts: a <b>{rm(bookingFee(grandTotal))}</b> WEEV booking fee ({BOOKING_FEE_PCT}%) locks your date. Then the <b>{rm((pkg.price * pkg.depositPct) / 100)}</b> deposit ({pkg.depositPct}%) is paid to {v.name} directly.</p>
      <label className="w-full flex flex-col gap-2">
        <span className="w-full text-[13px] font-semibold">Event date</span>
        <input type="date" value={date} min={addDays(TODAY, 1)} onChange={e => setDate(e.target.value)}
          className={cx('w-full px-3.5 py-3.5 leading-5 bg-surface rounded-[10px] text-[15px] field', err ? '!border-bahaya' : '')} aria-invalid={!!err} />
        {s.event && date !== s.event.date && date !== s.event.date2 && !err && <span className="w-full text-sm text-amaran">This isn't the date for {s.event.name} ({fmtDate(s.event.date)}). Make sure it's the right date.</span>}
      </label>
      {err && (
        <div role="alert" className="w-full flex flex-col gap-3 p-4 rounded-xl bg-bahaya-50">
          <div className="w-full flex flex-row items-center gap-2 text-sm font-semibold text-bahaya"><AlertCircle className="w-4 h-4 shrink-0" /><span className="flex-1 min-w-0">{err}</span></div>
          {taken && !past && (
            <>
              <span className="w-full text-sm text-body">Nearest available dates:</span>
              <div className="w-full flex flex-row flex-wrap gap-2">{nearFree(v, date).map(d => <Chip key={d} onClick={() => setDate(d)}>{fmtDate(d, true)}</Chip>)}</div>
            </>
          )}
        </div>
      )}
      {rival && !err && (
        <div role="alert" className="w-full flex flex-col gap-3 p-4 rounded-xl bg-amaran-50">
          <div className="w-full flex flex-row items-center gap-2 text-sm font-semibold text-amaran">
            <TriangleAlert className="w-4 h-4 shrink-0" />
            <span className="flex-1 min-w-0">You already have {vendorById(rival.vendorId)?.name} for {catById(v.cat).name} on this date.</span>
          </div>
          <label className="w-full flex flex-row items-center gap-3 text-sm text-body cursor-pointer">
            <input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} className="w-5 h-5 shrink-0 rounded-[6px] accent-hijau" />
            <span className="flex-1 min-w-0">I understand, continue anyway (e.g., need 2 photographers)</span>
          </label>
        </div>
      )}
      <label className="w-full flex flex-col gap-2">
        <span className="w-full text-[13px] font-semibold">Note for vendor (optional)</span>
        <textarea value={note} onChange={e => setNote(e.target.value)} rows={3} placeholder="e.g., solemnisation at 9am, sage & cream theme"
          className="w-full px-3.5 py-3 bg-surface rounded-[10px] text-[15px] resize-none field" />
      </label>
    </Sheet>
  );
}
