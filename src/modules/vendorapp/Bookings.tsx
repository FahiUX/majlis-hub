import { useMemo, useState } from 'react';
import { Check, CircleCheckBig, Download, Hourglass, Lock, MessageCircle, Phone, Search, TriangleAlert, X } from 'lucide-react';
import { nav } from '../../router';
import { useStore, addDays, TODAY } from '../../store';
import type { BookingStatus } from '../../data/types';
import { BOOKING_FEE_PCT, bookingFee, effective, feeOf } from '../booking/money';
import { buildPayments, depositDeadline } from '../booking/plan';
import { Button, Chip, Divider, EmptyState, Pill, Sheet, StatusChip, TopBar, cx, fmtDate, rm, statusLabel } from '../../components/ui';
import { Card, inputCls, patchBooking, pkgOf, sendMsg, useRows, type VRow } from './kit';
import { byUrgency, depositStatus, hoursLeft, replyLabel, toCsv, usedOn, wouldExceed } from './logic';

const FILTERS: [string, (s: BookingStatus) => boolean][] = [
  ['All', () => true],
  ['Requested', s => s === 'requested'],
  ['Fee due', s => s === 'deposit_due'],
  ['Confirmed', s => s === 'accepted' || s === 'confirmed'],
  ['Completed', s => s === 'completed' || s === 'reviewed'],
  ['Closed', s => ['declined', 'expired', 'lapsed', 'cancelled'].includes(s)],
];

function Countdown({ b }: { b: VRow }) {
  const h = hoursLeft(b);
  return (
    <span className={cx('w-full flex flex-row items-center gap-1.5 text-sm font-semibold', h < 6 ? 'text-bahaya' : 'text-amaran')}>
      {h < 6 ? <TriangleAlert className="w-4 h-4 shrink-0" /> : <Hourglass className="w-4 h-4 shrink-0" />}
      <span className="flex-1 min-w-0">Reply within {replyLabel(h)}</span>
    </span>
  );
}

const DEP_TONE = { Paid: 'hijau', Unpaid: 'amaran', Lapsed: 'muted' } as const;
export const DepositPill = ({ b }: { b: VRow }) => {
  const d = depositStatus(b);
  return d ? <Pill tone={DEP_TONE[d]}>{d === 'Paid' ? <Check className="w-3.5 h-3.5 shrink-0" /> : d === 'Lapsed' ? <X className="w-3.5 h-3.5 shrink-0" /> : <Hourglass className="w-3.5 h-3.5 shrink-0" />}Fee {d.toLowerCase()}</Pill> : null;
};

/* ---------- V-3.0 list ---------- */
export function BookingList() {
  const { s } = useStore();
  const rows = useRows();
  const [q, setQ] = useState('');
  const [f, setF] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [per, setPer] = useState(10);
  const [page, setPage] = useState(0);

  const list = useMemo(() => byUrgency(rows).filter(b => {
    const st = effective(b);
    const pkg = pkgOf(s, b.packageId)?.name ?? '';
    return FILTERS[f][1](st)
      && (!q || `${b.customer} ${b.place} ${pkg} ${b.id} ${b.note}`.toLowerCase().includes(q.toLowerCase()))
      && (!from || b.date >= from) && (!to || b.date <= to);
  }), [rows, f, q, from, to, s]);
  const pages = Math.max(1, Math.ceil(list.length / per));
  const shown = list.slice(page * per, page * per + per);

  const exportCsv = () => {
    const csv = toCsv([
      ['ID', 'Event date', 'Customer', 'Phone', 'Package', 'Pax', 'Estimate (RM)', 'Status', 'Time to reply', 'Deposit'],
      ...list.map(b => { const st = effective(b); return [b.id, b.date, b.customer, b.phone, pkgOf(s, b.packageId)?.name ?? '', b.pax, b.total, statusLabel(st), st === 'requested' ? replyLabel(hoursLeft(b)) : '', depositStatus(b) ?? '']; }),
    ]);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `bookings-${TODAY}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="w-full flex flex-col">
      <TopBar title="Bookings" fallback="/v" right={<button aria-label="Export CSV" onClick={exportCsv} className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:bg-sunk"><Download className="w-5 h-5 shrink-0" /></button>} />
      <div className="w-full flex flex-col gap-4 p-5">
        <label className="w-full flex flex-row items-center gap-2 px-3.5 py-3 rounded-full bg-surface field-within">
          <Search className="w-4 h-4 shrink-0 text-muted" />
          <input value={q} onChange={e => { setQ(e.target.value); setPage(0); }} placeholder="Search customer, location, package" aria-label="Search bookings" className="flex-1 min-w-0 bg-transparent outline-none text-[15px]" />
        </label>
        <div className="w-full flex flex-row gap-2 py-1 overflow-x-auto">
          {FILTERS.map(([label, fn], i) => (
            <Chip key={label} on={f === i} onClick={() => { setF(i); setPage(0); }}>{label} · {rows.filter(b => fn(effective(b))).length}</Chip>
          ))}
        </div>
        <div className="w-full flex flex-row items-end gap-3">
          <label className="flex-1 min-w-0 flex flex-col gap-1.5"><span className="w-full text-[13px] font-semibold">From</span><input type="date" value={from} onChange={e => { setFrom(e.target.value); setPage(0); }} className={inputCls()} /></label>
          <label className="flex-1 min-w-0 flex flex-col gap-1.5"><span className="w-full text-[13px] font-semibold">To</span><input type="date" value={to} min={from || undefined} onChange={e => { setTo(e.target.value); setPage(0); }} className={inputCls()} /></label>
        </div>
        {(from || to || q || f) ? <Button variant="ghost" onClick={() => { setQ(''); setF(0); setFrom(''); setTo(''); }}>Clear filters</Button> : null}

        {rows.length === 0 ? (
          <EmptyState pose="pointing" title="No requests yet" body="Complete your profile to rank higher in search." action={<Button onClick={() => nav('/v/profil')}>Complete profile</Button>} />
        ) : list.length === 0 ? (
          <EmptyState pose="binoculars" title="No matching bookings" body="Try adjusting your search or dates." />
        ) : (
          <div className="w-full flex flex-col gap-3">
            <span className="w-full text-sm text-muted">{list.length} {list.length === 1 ? 'booking' : 'bookings'} · sorted by urgency</span>
            {shown.map(b => {
              const st = effective(b);
              return (
                <div key={b.id} className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-surface shadow-card">
                  <button onClick={() => nav(`/v/tempahan/${b.id}`)} aria-label={`View ${b.id} ${b.customer}`} className="w-full flex flex-col gap-1 text-left">
                    <span className="w-full flex flex-row items-center gap-2">
                      <span className="flex-1 min-w-0 text-[15px] font-semibold">{b.customer}</span>
                      <span className="w-fit text-sm font-bold num">{rm(b.total)}</span>
                    </span>
                    <span className="w-full text-sm text-body">{fmtDate(b.date, true)} · {pkgOf(s, b.packageId)?.name}</span>
                    <span className="w-full text-sm text-muted">{b.pax} pax · {b.place} · {b.id}</span>
                  </button>
                  <div className="w-full flex flex-row flex-wrap items-center gap-2"><StatusChip s={st} />{st !== 'deposit_due' && <DepositPill b={b} />}</div>
                  {st === 'requested' && <Countdown b={b} />}
                  {st === 'requested' && (
                    <div className="w-full flex flex-row gap-3">
                      <Button variant="secondary" block onClick={() => nav(`/v/tempahan/${b.id}?aksi=tolak`)}>Decline</Button>
                      <Button block onClick={() => nav(`/v/tempahan/${b.id}?aksi=terima`)}>Accept</Button>
                    </div>
                  )}
                </div>
              );
            })}
            <div className="w-full flex flex-row items-center gap-3">
              <label className="flex-1 min-w-0 flex flex-row items-center gap-2 text-sm">
                <span className="w-fit shrink-0 text-muted">Per page</span>
                <select value={per} onChange={e => { setPer(Number(e.target.value)); setPage(0); }} className="w-fit px-3.5 py-2.5 rounded-[10px] bg-surface field">
                  {[10, 25, 50].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <Button variant="secondary" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}>‹</Button>
              <span className="w-fit text-sm num">{page + 1}/{pages}</span>
              <Button variant="secondary" aria-label="Next page" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>›</Button>
            </div>
            <Button variant="secondary" onClick={exportCsv}><Download className="w-4 h-4 shrink-0" />Export CSV</Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- V-3.1 / V-3.2 / V-9.0 detail ---------- */
const REASONS = ['Fully booked on this date', 'Outside service area', 'Other'];

export function BookingDetail({ id, action }: { id: string; action: string | null }) {
  const { s, set, toast } = useStore();
  const rows = useRows();
  const b = rows.find(x => x.id === id);
  const [accept, setAccept] = useState(action === 'terima');
  const [decline, setDecline] = useState(action === 'tolak');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelWhy, setCancelWhy] = useState('');
  const [cancelTried, setCancelTried] = useState(false);
  const [why, setWhy] = useState('');
  const [more, setMore] = useState('');
  const [alt, setAlt] = useState('');
  const [tried, setTried] = useState(false);

  if (!b) return (
    <div className="w-full flex flex-col"><TopBar title="Booking" fallback="/v/tempahan" />
      <EmptyState pose="head-scratch" title="Booking not found" action={<Button onClick={() => nav('/v/tempahan')}>All bookings</Button>} />
    </div>
  );
  const st = effective(b);
  const fee = feeOf(b);
  const pkg = pkgOf(s, b.packageId) ?? s.listing.packages[0];
  const over = wouldExceed(rows, b, s.listing.capacity);
  const blocked = s.listing.blocked.includes(b.date);
  const canComplete = st === 'confirmed' && b.date < TODAY;

  const doAccept = () => {
    const deadline = depositDeadline(b.date);
    set(patchBooking(b.id, x => ({ status: 'deposit_due', depositDeadline: deadline, fee: { amount: bookingFee(x.total) }, payments: buildPayments(pkg, x.total, x.date, deadline) })));
    setAccept(false);
    toast(`Booking ${b.id} accepted. Customer has until ${fmtDate(deadline)} to pay the WEEV booking fee to lock the date.`);
  };
  const markReceived = (idx: number) => {
    set(patchBooking(b.id, x => ({
      payments: x.payments.map((p, i) => (i === idx ? { ...p, paidAt: p.paidAt ?? TODAY, vendorConfirmedAt: TODAY } : p)),
    })));
    toast(`Marked "${b.payments[idx]?.label}" as received`);
  };
  const reasonText = why === 'Other' ? more.trim() : why;
  const reasonErr = tried && (!why ? 'Select a reason' : why === 'Other' && !more.trim() ? 'Enter the reason' : '');
  const doDecline = () => {
    setTried(true);
    if (!why || (why === 'Other' && !more.trim())) return;
    set(patchBooking(b.id, () => ({ status: 'declined', cancelReason: alt ? `${reasonText} · Suggested date: ${fmtDate(alt)}` : reasonText })));
    if (alt) set(sendMsg(b, `Sorry, ${fmtDate(b.date)} is not available. I suggest ${fmtDate(alt, true)} — feel free to send a new request for that date.`));
    setDecline(false);
    toast(`Booking ${b.id} declined`);
  };
  const complete = () => { set(patchBooking(b.id, () => ({ status: 'completed' }))); toast('Marked as completed. The customer can now leave a review.'); };
  const doCancel = () => {
    setCancelTried(true);
    if (!cancelWhy.trim()) return;
    set(patchBooking(b.id, x => {
      const f = feeOf(x);
      return {
        status: 'cancelled',
        cancelReason: `Cancelled by vendor: ${cancelWhy.trim()}`,
        ...(f.paidAt && !f.refundedAt ? { fee: { ...f, refundedAt: TODAY } } : {}),
      };
    }));
    setCancelOpen(false);
    setCancelWhy('');
    setCancelTried(false);
    toast(`Booking ${b.id} cancelled. WEEV booking fee refunded to ${b.customer}.`);
  };

  return (
    <div className="w-full flex flex-col">
      <TopBar title={`Booking ${b.id}`} fallback="/v/tempahan" />
      <div className="w-full flex flex-col gap-4 p-5">
        <Card>
          <span className="w-full text-lg font-semibold">{b.customer}</span>
          <span className="w-full flex flex-row items-center gap-1.5 text-sm text-body"><Phone className="w-4 h-4 shrink-0 text-muted" /><span className="flex-1 min-w-0">{b.phone}</span></span>
          <div className="w-full flex flex-row flex-wrap items-center gap-2"><StatusChip s={st} />{st !== 'deposit_due' && <DepositPill b={b} />}</div>
          {st === 'requested' && <Countdown b={b} />}
        </Card>

        {st === 'requested' && (
          <div className="w-full flex flex-row gap-3">
            <Button variant="secondary" block onClick={() => setDecline(true)}>Decline</Button>
            <Button block onClick={() => setAccept(true)}>Accept</Button>
          </div>
        )}

        <Card>
          {[['Package', pkg?.name ?? '-'], ['Event date', fmtDate(b.date, true)], ['Estimate', rm(b.total)], ['Guests', `${b.pax} pax`], ['Location', b.place], ['Submitted', fmtDate(b.createdAt)],
            ...(b.note ? [['Note', b.note]] : []), ...(b.cancelReason ? [[st === 'declined' ? 'Decline reason' : 'Cancel reason', b.cancelReason]] : [])].map(([k, v]) => (
            <div key={k} className="w-full flex flex-row items-start gap-3 text-sm"><span className="w-[104px] shrink-0 text-muted">{k}</span><span className="flex-1 min-w-0 font-medium num">{v}</span></div>
          ))}
        </Card>

        {b.payments.length > 0 && (
          <Card>
            <div className="w-full flex flex-row items-center justify-between gap-2">
              <h2 className="flex-1 min-w-0 text-base font-semibold">Payments (direct to you)</h2>
              <span className="w-fit text-xs text-muted num">
                WEEV fee ({BOOKING_FEE_PCT}%): {rm(fee.amount)} · {fee.refundedAt ? 'Refunded' : fee.paidAt ? 'Paid' : 'Unpaid'}
              </span>
            </div>
            {st === 'deposit_due' && (
              <span className="w-full flex flex-row items-start gap-2 text-sm text-amaran">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="flex-1 min-w-0">Waiting for {b.customer} to pay the WEEV booking fee ({rm(fee.amount)}) by {fmtDate(b.depositDeadline ?? TODAY)} to lock the date.</span>
              </span>
            )}
            {b.payments.map((p, i) => {
              const confirmed = !!p.vendorConfirmedAt;
              return (
                <div key={p.label} className="w-full flex flex-col gap-2.5">
                  {i > 0 && <Divider />}
                  <div className="w-full flex flex-row items-center gap-3">
                    <span className={cx('w-8 h-8 shrink-0 rounded-full flex items-center justify-center', confirmed || p.paidAt ? 'bg-hijau text-white' : 'bg-sunk text-muted')}>{confirmed || p.paidAt ? <Check className="w-4 h-4 shrink-0" /> : <span className="text-xs font-bold">{i + 1}</span>}</span>
                    <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className="w-full text-sm font-semibold">{p.label}</span>
                      <span className="w-full text-xs text-muted">
                        {p.paidAt
                          ? `Paid to you directly · Customer marked paid ${fmtDate(p.paidAt)}`
                          : `Customer pays you directly · ${p.due < TODAY && st !== 'lapsed' ? 'Overdue · ' : ''}Due ${fmtDate(p.due)}`}
                      </span>
                      {confirmed && (
                        <div className="pt-0.5">
                          <Pill tone="hijau"><Check className="w-3.5 h-3.5 shrink-0" />Received {fmtDate(p.vendorConfirmedAt!)}</Pill>
                        </div>
                      )}
                    </span>
                    <span className="w-fit text-sm font-bold num">{rm(p.amount)}</span>
                  </div>
                  {!!fee.paidAt && !confirmed && !['lapsed', 'cancelled', 'declined', 'expired'].includes(st) && (
                    <Button variant="secondary" onClick={() => markReceived(i)}><Check className="w-4 h-4 shrink-0" />Mark as received</Button>
                  )}
                </div>
              );
            })}
          </Card>
        )}

        {canComplete && (
          <div className="w-full flex flex-col gap-2 p-4 rounded-xl bg-sunk">
            <span className="w-full text-sm text-body">The event took place on {fmtDate(b.date)}. Mark as completed to open customer reviews. If left unmarked, it auto-completes on {fmtDate(addDays(b.date, 2))}.</span>
            <Button onClick={complete}><CircleCheckBig className="w-4 h-4 shrink-0" />Mark completed</Button>
          </div>
        )}
        {st === 'confirmed' && !canComplete && <p className="w-full text-sm text-muted">Can be marked completed after {fmtDate(b.date)}.</p>}
        {st === 'cancelled' && (
          <p className="w-full text-sm text-muted">
            {b.cancelReason?.startsWith('Cancelled by vendor')
              ? 'You cancelled this booking. The WEEV booking fee was refunded to the customer.'
              : 'The customer cancelled this booking, so it cannot be marked completed.'}
          </p>
        )}

        <Button variant="secondary" onClick={() => nav(`/v/mesej/${b.id}`)}><MessageCircle className="w-4 h-4 shrink-0" />Message {b.customer.split(' ')[0]}</Button>
        {st === 'confirmed' && (
          <Button variant="danger" onClick={() => setCancelOpen(true)}>Cancel booking</Button>
        )}
      </div>

      <Sheet open={accept} onClose={() => setAccept(false)} title="Accept booking?"
        footer={<><Button variant="secondary" block onClick={() => setAccept(false)}>Cancel</Button><Button block onClick={doAccept}>{over || blocked ? 'Accept anyway' : 'Accept'}</Button></>}>
        {(over || blocked) && (
          <div role="alert" className="w-full flex flex-row gap-2 p-4 rounded-xl bg-amaran-50 text-amaran">
            <TriangleAlert className="w-4 h-4 shrink-0" />
            <span className="flex-1 min-w-0 text-sm">{blocked ? <><b>You blocked this date.</b> <span className="text-body">Accepting will use a slot on a blocked date.</span></> : <><b>Exceeds daily capacity.</b> <span className="text-body">{usedOn(rows, b.date, b.id)} of {s.listing.capacity} slots on {fmtDate(b.date)} are already taken.</span></>}</span>
          </div>
        )}
        <p className="w-full text-sm text-body">{b.customer} will have until {fmtDate(depositDeadline(b.date))} to pay the {rm(bookingFee(b.total))} WEEV booking fee ({BOOKING_FEE_PCT}%) to lock {fmtDate(b.date)}. Your deposit and instalments are paid directly to you.</p>
      </Sheet>

      <Sheet open={decline} onClose={() => setDecline(false)} title="Decline request"
        footer={<><Button variant="secondary" block onClick={() => setDecline(false)}>Cancel</Button><Button variant="danger" block onClick={doDecline}>Decline</Button></>}>
        <div role="radiogroup" aria-label="Decline reason" className="w-full flex flex-col gap-2">
          {REASONS.map(rs => (
            <label key={rs} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-xl border cursor-pointer', why === rs ? 'border-2 border-hijau bg-pucuk-50' : 'border-line bg-surface')}>
              <input type="radio" name="why" checked={why === rs} onChange={() => setWhy(rs)} className="w-5 h-5 shrink-0 accent-hijau" />
              <span className="flex-1 min-w-0 text-sm">{rs === 'Fully booked on this date' ? 'Fully booked' : rs}</span>
            </label>
          ))}
        </div>
        {why === 'Other' && <textarea value={more} onChange={e => setMore(e.target.value)} rows={3} aria-label="Other reason" placeholder="Enter your reason" className={cx(inputCls(tried && !more.trim()), 'resize-none')} />}
        {reasonErr && <span role="alert" className="w-full text-sm text-bahaya">{reasonErr}</span>}
        <label className="w-full flex flex-col gap-1.5">
          <span className="w-full text-[13px] font-semibold">Suggest another date (optional)</span>
          <input type="date" value={alt} min={TODAY} onChange={e => setAlt(e.target.value)} className={inputCls()} />
          <span className="w-full text-xs text-muted">The suggestion is sent as a message to the customer.</span>
        </label>
      </Sheet>

      <Sheet open={cancelOpen} onClose={() => { setCancelOpen(false); setCancelTried(false); }} title="Cancel confirmed booking?"
        footer={<><Button variant="secondary" block onClick={() => { setCancelOpen(false); setCancelTried(false); }}>Keep booking</Button><Button variant="danger" block onClick={doCancel}>Confirm cancel</Button></>}>
        <div role="alert" className="w-full flex flex-row gap-2 p-4 rounded-xl bg-amaran-50 text-amaran">
          <TriangleAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1 min-w-0 text-sm text-body">
            Cancelling a date-locked booking automatically refunds the <b className="text-ink">{rm(fee.amount)}</b> WEEV booking fee to {b.customer}. Any deposit paid directly to you must be refunded according to your cancellation policy.
          </span>
        </div>
        <label className="w-full flex flex-col gap-1.5">
          <span className="w-full text-[13px] font-semibold">Reason for cancellation</span>
          <textarea value={cancelWhy} onChange={e => setCancelWhy(e.target.value)} rows={3} placeholder="Explain why you need to cancel" className={cx(inputCls(cancelTried && !cancelWhy.trim()), 'resize-none')} />
          {cancelTried && !cancelWhy.trim() && <span role="alert" className="w-full text-sm text-bahaya">Enter a reason</span>}
        </label>
      </Sheet>
    </div>
  );
}
