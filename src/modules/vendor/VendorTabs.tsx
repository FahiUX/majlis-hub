import { useState } from 'react';
import { Check, Flag, MessageCircle, ShieldCheck } from 'lucide-react';
import { useStore } from '../../store';
import { nav } from '../../router';
import type { Vendor } from '../../data/types';
import { Button, Divider, EmptyState, Img, Pill, Sheet, Stars, cx, fmtDate, rm } from '../../components/ui';
import { effective } from '../booking/BookingList';
import { BOOKING_FEE_PCT } from '../booking/money';
import { useMyReviews } from './reviews';
import { usePrefs, useT } from '../../prefs';

export function PackagesTab({ v, onBook, onQuote }: { v: Vendor; onBook: (pkgId: string) => void; onQuote: () => void }) {
  // C-2.1 edge: a long menu shows 3 and collapses the rest behind "Lihat menu penuh"
  const t = useT();
  const [full, setFull] = useState(false);
  const list = full ? v.packages : v.packages.slice(0, 3);
  return (
    <>
      <h2 className="w-full text-xl font-semibold">{t('Packages')}</h2>
      {list.map(p => (
        <div key={p.id} className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <div className="w-full flex flex-row items-center gap-3">
            <h3 className="flex-1 min-w-0 text-base font-semibold">{p.name}</h3>
            <span className="w-fit text-lg font-bold num">{rm(p.price)}</span>
          </div>
          <div className="w-full flex flex-col gap-2">
            {p.includes.map(i => (
              <div key={i} className="w-full flex flex-row items-center gap-2 text-sm text-body">
                <Check className="w-4 h-4 shrink-0 text-hijau" /><span className="flex-1 min-w-0">{i}</span>
              </div>
            ))}
          </div>
          <Divider />
          <div className="w-full flex flex-col gap-1.5">
            <span className="w-full text-[13px] font-semibold num">{t('{amount} deposit ({pct}%) · {n} payments to the vendor', { amount: rm((p.price * p.depositPct) / 100), pct: p.depositPct, n: p.plan.length })}</span>
            <span className="w-full text-xs font-semibold text-hijau">{t('No payment now. After the vendor accepts, a {pct}% WEEV booking fee locks your date.', { pct: BOOKING_FEE_PCT })}</span>
            {p.plan.map(i => (
              <div key={i.label} className="w-full flex flex-row items-center gap-2 text-sm text-body">
                <span className="flex-1 min-w-0">{t(i.label)} ({i.pct}%)</span>
                <span className="w-fit text-muted">{i.daysBefore === null ? t('within 30 days') : t('{n} days before event', { n: i.daysBefore })}</span>
              </div>
            ))}
            <span className="w-full pt-1 text-sm text-body"><b className="text-ink">{t('If you cancel:')}</b> {t(v.cancelPolicy ?? '')} {t('The vendor refunds you directly.')}</span>
          </div>
          <Button variant="secondary" onClick={() => onBook(p.id)}>{t('Select this package')}</Button>
        </div>
      ))}
      {v.packages.length > 3 && <Button variant="secondary" onClick={() => setFull(f => !f)}>{full ? t('Show less') : t('View full menu ({n} packages)', { n: v.packages.length })}</Button>}
      <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
        <p className="w-full text-sm text-body">{t("Can't find the right package? Request a custom quote for your date and guest count.")}</p>
        <Button variant="secondary" onClick={onQuote}><MessageCircle className="w-4 h-4 shrink-0" />{t('Request a quote')}</Button>
      </div>
      <Calendar v={v} />
    </>
  );
}

/** Feb 2027 availability, the month of the demo event (spec C-2.2) */
function Calendar({ v }: { v: Vendor }) {
  const { s } = useStore();
  const { t, lang } = usePrefs();
  const ev = s.event?.date ?? '2027-02-14';
  const [y, m] = ev.split('-').map(Number);
  const first = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  const iso = (d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const cells = [...Array(first).fill(0), ...Array.from({ length: days }, (_, i) => i + 1)];
  // OD10: a date is held while a customer's deposit is due. Mine = my deposit_due booking; others = demo hold.
  // The customer's own dates always win over "taken", so her lock never reads as someone else's (PM audit B2).
  const mineHeld = s.bookings.filter(b => b.vendorId === v.id && effective(b) === 'deposit_due').map(b => b.date);
  const mineBooked = s.bookings.filter(b => b.vendorId === v.id && ['confirmed', 'completed', 'reviewed'].includes(effective(b))).map(b => b.date);
  const mineAsked = s.bookings.filter(b => b.vendorId === v.id && ['requested', 'accepted'].includes(effective(b))).map(b => b.date);
  const isMine = (d: string) => mineBooked.includes(d) || mineHeld.includes(d) || mineAsked.includes(d);
  const evBusy = v.busy.includes(ev) && !isMine(ev);
  const evText = mineBooked.includes(ev) ? ['bg-pucuk-50 text-hijau', t('your booking, date locked in')]
    : mineHeld.includes(ev) ? ['bg-amaran-50 text-amaran', t('held for you, pay the booking fee to lock in')]
      : mineAsked.includes(ev) ? ['bg-pucuk-50 text-hijau', t('your request is awaiting vendor reply')]
        : evBusy ? ['bg-bahaya-50 text-bahaya', t('already booked')] : v.limited.includes(ev) ? ['bg-pucuk-50 text-hijau', t('available, 1 slot left')] : ['bg-pucuk-50 text-hijau', t('available')];
  const othersHeld = v.id % 2 === 0 && !v.busy.includes(`${y}-${String(m).padStart(2, '0')}-20`) ? [`${y}-${String(m).padStart(2, '0')}-20`] : [];
  return (
    <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
      <h2 className="w-full text-xl font-semibold">{t('Availability · {month}', { month: new Date(y, m - 1, 1).toLocaleDateString(lang === 'ms' ? 'ms-MY' : 'en-MY', { month: 'short', year: 'numeric' }) })}</h2>
      <div className={cx('w-full flex flex-row items-center gap-2 p-3 rounded-xl text-sm font-semibold', evText[0])}>
        <span className="flex-1 min-w-0">{t('Your event date ({date}): {status}', { date: fmtDate(ev), status: evText[1] })}</span>
      </div>
      <div className="w-full grid grid-cols-7 gap-1 text-center">
        {(lang === 'ms' ? ['A', 'I', 'S', 'R', 'K', 'J', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']).map((d, i) => <span key={i} className="text-xs font-semibold text-muted">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const own = mineBooked.includes(iso(d));
          const busy = !isMine(iso(d)) && v.busy.includes(iso(d));
          const held = !busy && !own && (mineHeld.includes(iso(d)) || othersHeld.includes(iso(d)));
          const mine = iso(d) === ev;
          const myHold = mineHeld.includes(iso(d));
          const slot = !own && !busy && !held && v.limited.includes(iso(d));
          const label = t(own ? 'your booking' : busy ? 'booked' : held ? (myHold ? 'held for you' : 'held, awaiting booking fee') : mineAsked.includes(iso(d)) ? 'available, your request sent' : slot ? '1 slot left' : 'available');
          return (
            <span key={i} role="img" aria-label={mine ? t('{day}: {status}, your event date', { day: d, status: label }) : `${d}: ${label}`}
              className={cx('h-10 flex items-center justify-center rounded-full text-sm num', own ? 'text-white bg-hijau font-semibold' : busy ? 'text-muted line-through bg-skeleton' : held ? cx('text-amaran bg-amaran-50 border border-amaran', !myHold && 'border-dashed') : slot ? 'text-hijau bg-pucuk-100 font-semibold' : 'text-ink', mine && 'ring-2 ring-hijau font-bold')}>
              {d}
            </span>
          );
        })}
      </div>
      <div className="w-full flex flex-row flex-wrap items-center gap-4 text-xs text-body">
        <span className="w-fit flex flex-row items-center gap-1.5"><span className="w-3 h-3 shrink-0 rounded-full bg-surface border border-line2" />{t('Available')}</span>
        <span className="w-fit flex flex-row items-center gap-1.5"><span className="w-3 h-3 shrink-0 rounded-full bg-skeleton" />{t('Booked (crossed out)')}</span>
        <span className="w-fit flex flex-row items-center gap-1.5"><span className="w-3 h-3 shrink-0 rounded-full bg-amaran-50 border border-amaran" />{t('Held for you')}</span>
        <span className="w-fit flex flex-row items-center gap-1.5"><span className="w-3 h-3 shrink-0 rounded-full bg-amaran-50 border border-dashed border-amaran" />{t('Held (another couple, booking fee not paid yet)')}</span>
        <span className="w-fit flex flex-row items-center gap-1.5"><span className="w-3 h-3 shrink-0 rounded-full bg-pucuk-100" />{t('1 slot left')}</span>
        <span className="w-fit flex flex-row items-center gap-1.5"><span className="w-3 h-3 shrink-0 rounded-full ring-2 ring-hijau" />{t('Your event date')}</span>
        <span className="w-fit flex flex-row items-center gap-1.5"><span className="w-3 h-3 shrink-0 rounded-full bg-hijau" />{t('Your booking')}</span>
      </div>
    </div>
  );
}

const REPORT = ['Not a real customer', 'Abusive or offensive language', 'Personal information', 'Other'];

export function ReviewsTab({ v, score }: { v: Vendor; score: { rating: number; reviews: number } }) {
  const { toast } = useStore();
  const t = useT();
  const mine = useMyReviews(v.id);
  const [all3, setAll] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [why, setWhy] = useState('');
  const all = [...mine.map(r => ({ name: r.name, rating: r.rating, date: fmtDate(r.at).replace(/^\d+ /, ''), text: r.text, photos: r.photos, reply: undefined as string | undefined, isNew: true })),
    ...v.sampleReviews.map(r => ({ ...r, photos: [] as string[], isNew: false }))];
  const shown = all3 ? all : all.slice(0, 2);
  if (!all.length) return <EmptyState pose="sleeping-nest" title={t('No reviews yet')} body={t('Reviews come only from customers who completed a booking through WEEV.')} />;
  return (
    <>
      <div className="w-full flex flex-row items-center gap-4 p-5 rounded-2xl bg-surface shadow-card">
        <div className="w-fit flex flex-col items-center gap-1">
          <span className="w-fit font-display text-5xl leading-[52px] font-extrabold num">{score.rating.toFixed(1)}</span>
          <Stars n={score.rating} />
          <span className="w-fit text-xs text-muted num">{t('{n} reviews', { n: score.reviews })}</span>
        </div>
        <p className="flex-1 min-w-0 flex flex-row items-start gap-2 text-sm text-body"><ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-hijau" /><span className="flex-1 min-w-0">{t('Every review is from a couple who booked and paid through WEEV.')}</span></p>
      </div>
      {shown.map(rv => (
        <div key={rv.name + rv.text.slice(0, 12)} className="w-full flex flex-col gap-2.5 p-5 rounded-2xl bg-surface shadow-card">
          <div className="w-full flex flex-row items-center gap-3">
            <span className="w-10 h-10 shrink-0 rounded-full bg-sunk text-hijau text-sm font-bold flex items-center justify-center">{rv.name[0]}</span>
            <div className="flex-1 min-w-0 flex flex-col">
              <span className="w-full text-sm font-semibold">{rv.name}</span>
              <span className="w-full text-xs text-muted">{rv.isNew ? t('New') + ' · ' : ''}{t('Wedding')} · {t(rv.date)}</span>
            </div>
            <Stars n={rv.rating} size={12} />
          </div>
          <Pill><ShieldCheck className="w-3.5 h-3.5 shrink-0" />{t('Booked via WEEV')}</Pill>
          <p className="w-full text-[15px] leading-[22px] text-body">{rv.text}</p>
          {rv.photos.length > 0 && (
            <div className="w-full flex flex-row flex-wrap gap-2">{rv.photos.map(g => <Img key={g} src={g} cat={v.cat} alt={t('Photo from customer')} className="w-16 h-16 shrink-0 rounded-xl" />)}</div>
          )}
          {rv.reply && (
            <div className="w-full flex flex-col gap-1 p-3 rounded-xl bg-sunk">
              <span className="w-full text-xs font-semibold text-hijau">{t('Reply from {name}', { name: v.name })}</span>
              <span className="w-full text-sm text-body">{rv.reply}</span>
            </div>
          )}
          {!rv.isNew && <button onClick={() => { setWhy(''); setReport(rv.name); }} className="w-fit flex flex-row items-center gap-1.5 py-3 text-xs font-semibold text-muted"><Flag className="w-3.5 h-3.5 shrink-0" />{t('Report')}</button>}
        </div>
      ))}
      {all3 && <p className="w-full text-xs text-muted text-center num">{t('Showing {n} most recent reviews of {total}', { n: all.length, total: score.reviews })}</p>}
      {all.length > 2 && <Button variant="secondary" onClick={() => setAll(o => !o)}>{all3 ? t('Show less') : t('View {n} more reviews', { n: all.length - 2 })}</Button>}
      <Sheet open={report !== null} onClose={() => setReport(null)} title={t('Report review')}
        footer={<Button block disabled={!why} onClick={() => { setReport(null); toast(t('Report submitted. The WEEV team will review this.')); }}>{why ? t('Submit report') : t('Pick a reason')}</Button>}>
        <p className="w-full text-sm text-body">{t('Review by {name}. Why are you reporting it?', { name: report ?? '' })}</p>
        <div role="radiogroup" aria-label={t('Report reason')} className="w-full flex flex-col gap-2">
          {REPORT.map(r => (
            <label key={r} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-xl border cursor-pointer', why === r ? 'border-2 border-hijau bg-pucuk-50' : 'border-line bg-surface')}>
              <input type="radio" name="rep" checked={why === r} onChange={() => setWhy(r)} className="w-5 h-5 shrink-0 accent-hijau" />
              <span className="flex-1 min-w-0 text-sm">{t(r)}</span>
            </label>
          ))}
        </div>
      </Sheet>
    </>
  );
}

export function PortfolioTab({ v }: { v: Vendor }) {
  const t = useT();
  const pics = [...v.gallery, ...v.gallery];
  const rows = Array.from({ length: Math.ceil(pics.length / 2) }, (_, i) => pics.slice(i * 2, i * 2 + 2));
  return (
    <div className="w-full flex flex-col gap-2">
      {rows.map((row, i) => (
        <div key={i} className="w-full flex flex-row gap-2">
          {row.map((g, j) => <Img key={j} src={g} cat={v.cat} alt={t('Portfolio {name} {n}', { name: v.name, n: i * 2 + j + 1 })} className="flex-1 min-w-0 aspect-square rounded-xl" />)}
        </div>
      ))}
    </div>
  );
}

export function AboutTab({ v }: { v: Vendor }) {
  const t = useT();
  const rows: [string, string][] = [[t('Area'), `${v.area}, ${v.state}`], [t('Verified since'), t(v.since)], [t('Response time'), t(v.reply)], [t('Cancellation policy'), t(v.cancelPolicy ?? '')]];
  return (
    <>
      <p className="w-full text-[15px] leading-[22px] text-body">{v.about}</p>
      <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
        {rows.map(([k, val]) => (
          <div key={k} className="w-full flex flex-row items-start gap-3 text-sm">
            <span className="w-[120px] shrink-0 text-muted">{k}</span>
            <span className="flex-1 min-w-0">{val}</span>
          </div>
        ))}
      </div>
      <Button variant="secondary" onClick={() => nav(`/mesej/${v.id}`)}><MessageCircle className="w-4 h-4 shrink-0" />{t('Message vendor')}</Button>
    </>
  );
}
