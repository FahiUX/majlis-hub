import { useEffect, useState } from 'react';
import { BadgeCheck, Banknote, BellRing, CalendarX, Check, CircleCheckBig, Flag, Hourglass, Lock, MessageCircle, PencilLine, PiggyBank, ReceiptText, Sparkles, Star, TriangleAlert } from 'lucide-react';
import { useStore, daysBetween, TODAY } from '../../store';
import { nav } from '../../router';
import { VENDORS, kmFrom, vendorById } from '../../data/mock';
import type { BookingStatus, Vendor } from '../../data/types';
import { Button, Divider, EmptyState, Img, Pill, StatusChip, TopBar, VerifiedBadge, cx, fmtDate, plural, rm } from '../../components/ui';
import { DepositLine, effective } from './BookingList';
import { CancelSheet, MarkPaidSheet, PaySheet, ReceiptSheet, ReportSheet } from './BookingSheets';
import { buildPayments, depositDeadline } from './plan';
import { feeOf, payAccountOf, reminders } from './money';
import ReviewSheet from './ReviewSheet';
import MoneyFaq from './MoneyFaq';
import { loadReviews, reviewsChanged } from '../vendor/reviews';
import { usePrefs } from '../../prefs';

const STEPS = ['Requested', 'Accepted', 'Booking fee', 'Date locked', 'Completed'];
const STEP_OF: Partial<Record<BookingStatus, number>> = { requested: 0, accepted: 1, deposit_due: 2, confirmed: 3, completed: 4, reviewed: 4 };

/** "Try similar vendors": 3 same-category vendors free on the date (C-4.1 expired / declined) */
function Similar({ v, date, place }: { v: Vendor; date: string; place?: string }) {
  const { t } = usePrefs();
  const list = VENDORS.filter(x => x.cat === v.cat && x.id !== v.id && !x.busy.includes(date)).sort((a, b) => b.rating - a.rating).slice(0, 3);
  if (!list.length) return null;
  return (
    <div className="w-full flex flex-col gap-3">
      <h2 className="w-full text-base font-semibold">{t('Try similar vendors')}</h2>
      {list.map(x => (
        <button key={x.id} onClick={() => nav(`/vendor/${x.id}`)} className="w-full flex flex-row items-center gap-3 p-3 rounded-2xl bg-surface shadow-card text-left">
          <Img src={x.img} cat={x.cat} alt="" className="w-12 h-12 shrink-0 rounded-xl" />
          <span className="flex-1 min-w-0 flex flex-col">
            <span className="w-full text-sm font-semibold">{x.name}</span>
            <span className="w-full text-xs text-muted">{x.area} · {kmFrom(x, place)} km · {t('available {date}', { date: fmtDate(date) })}</span>
          </span>
          <span className="w-fit flex flex-row items-center gap-1 text-sm font-semibold num"><Star aria-hidden className="w-3.5 h-3.5 shrink-0 fill-emas text-emas-teks" />{x.rating.toFixed(1)}</span>
        </button>
      ))}
    </div>
  );
}

export default function BookingDetail({ id }: { id?: number | string }) {
  const { s, set, toast } = useStore();
  const { t, demo } = usePrefs();
  const days = (n: number) => plural(n, t('day'), t('days'));
  const [pay, setPay] = useState(false);
  const [receipt, setReceipt] = useState(false);
  const [mark, setMark] = useState<number | null>(null);
  const [report, setReport] = useState(false);
  const [cancel, setCancel] = useState(false);
  const [review, setReview] = useState(false);
  const [mine, setMine] = useState(() => loadReviews().find(r => r.bookingId === id));
  useEffect(() => {
    const on = () => setMine(loadReviews().find(r => r.bookingId === id));
    window.addEventListener(reviewsChanged, on);
    return () => window.removeEventListener(reviewsChanged, on);
  }, [id]);
  const b = s.bookings.find(x => x.id === id);
  const v = b && vendorById(b.vendorId);
  if (!b || !v) return (
    <div className="w-full flex flex-col"><TopBar title={t('Booking')} fallback="/tempahan" />
      <EmptyState pose="head-scratch" title={t('Booking not found')} action={<Button onClick={() => nav('/tempahan')}>{t('All bookings')}</Button>} />
    </div>
  );
  const pkg = v.packages.find(p => p.id === b.packageId) ?? v.packages[0];
  const st = effective(b);
  const step = STEP_OF[st];
  const left = daysBetween(TODAY, b.depositDeadline ?? TODAY);
  const nextDue = b.payments.findIndex(p => !p.paidAt);
  // reminder schedule for the next payment the customer owes (C-4.4)
  const remindFor = st === 'deposit_due' && b.depositDeadline ? { label: t('Booking fee'), due: b.depositDeadline }
    : st === 'confirmed' && nextDue >= 0 ? { label: t('{label} to {vendor}', { label: t(b.payments[nextDue].label), vendor: v.name }), due: b.payments[nextDue].due } : undefined;
  const fee = feeOf(b);
  const acct = payAccountOf(v);

  const simulateAccept = () => {
    const deadline = depositDeadline(b.date);
    set(p => ({ bookings: p.bookings.map(x => (x.id === b.id ? { ...x, status: 'deposit_due', depositDeadline: deadline, payments: buildPayments(pkg, x.total, x.date, deadline) } : x)) }));
    toast(t('{vendor} accepted your request', { vendor: v.name }));
  };

  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Booking {id}', { id: b.id })} fallback="/tempahan" />
      <div className="w-full flex flex-col gap-4 p-5">
        <button onClick={() => nav(`/vendor/${v.id}`)} className="w-full flex flex-row items-center gap-3 p-4 rounded-2xl bg-surface shadow-card text-left">
          <Img src={v.img} cat={v.cat} alt="" className="w-16 h-16 shrink-0 rounded-xl" />
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <span className="w-full text-base font-semibold">{v.name}</span>
            <VerifiedBadge v={v} />
          </div>
        </button>
        <StatusChip s={st} />

        {st === 'deposit_due' && (
          <div className={cx('w-full flex flex-col gap-3 p-5 rounded-2xl border-2', left <= 3 ? 'border-bahaya bg-bahaya-50' : 'border-amaran/40 bg-amaran-50')}>
            <p className="w-full text-base font-semibold">{t('{vendor} accepted. Pay the {fee} booking fee to lock in {date}', { vendor: v.name, fee: rm(fee.amount), date: fmtDate(b.date) })}</p>
            <DepositLine b={b} />
            <span className="w-full flex flex-row items-center gap-1.5 text-sm text-body"><Lock className="w-4 h-4 shrink-0" /><span className="flex-1 min-w-0">{t("Your date is held until {date}. If the booking fee isn't paid by then, the date is released.", { date: fmtDate(b.depositDeadline ?? TODAY) })}</span></span>
            <span className="w-full text-sm text-body">{t('This is the only payment through WEEV. The {amount} deposit is paid to {vendor} directly after.', { amount: rm(b.payments[0]?.amount ?? 0), vendor: v.name })}</span>
            <Button block onClick={() => setPay(true)}>{t('Pay booking fee {fee}', { fee: rm(fee.amount) })}</Button>
          </div>
        )}

        {st === 'lapsed' && (
          <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
            <span className="w-full flex flex-row items-center gap-2 text-base font-semibold"><CalendarX className="w-5 h-5 shrink-0 text-muted" /><span className="flex-1 min-w-0">{t('Booking lapsed')}</span></span>
            <p className="w-full text-sm text-body">{t("The booking fee wasn't paid before {date}, so the date has been released.", { date: fmtDate(b.depositDeadline ?? TODAY) })}</p>
            {v.busy.includes(b.date) ? <p className="w-full text-sm text-muted">{t('This date has already been taken by someone else.')}</p> : <Button block onClick={() => nav(`/vendor/${v.id}?book=1`)}>{t('Book again')}</Button>}
          </div>
        )}

        {(st === 'expired' || st === 'declined') && (
          <div className="w-full flex flex-col gap-2 p-5 rounded-2xl bg-surface shadow-card">
            <span className="w-full flex flex-row items-center gap-2 text-base font-semibold"><CalendarX className="w-5 h-5 shrink-0 text-muted" /><span className="flex-1 min-w-0">{st === 'expired' ? t("Vendor didn't reply within 48 hours") : t('Vendor declined this request')}</span></span>
            <p className="w-full text-sm text-body">{st === 'expired' ? t('This request expired automatically so you can keep searching. No charges were made.') : t('Reason: {reason}. No charges were made.', { reason: b.cancelReason ? t(b.cancelReason) : t('not specified') })}</p>
          </div>
        )}
        {(st === 'expired' || st === 'declined') && <Similar v={v} date={b.date} place={s.event?.place} />}

        {(st === 'completed' || st === 'reviewed') && (
          <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
            {mine ? (
              <>
                <span className="w-full text-base font-semibold">{t('Your review')}</span>
                <span className="w-fit flex flex-row items-center gap-0.5" aria-label={t('{n} out of 5 stars', { n: mine.rating })}>{[1, 2, 3, 4, 5].map(n => <Star key={n} className={cx('w-4 h-4 shrink-0', n <= mine.rating ? 'fill-emas text-emas-teks' : 'fill-none text-line2')} />)}</span>
                <p className="w-full text-sm text-body">{mine.text}</p>
                {daysBetween(mine.at, TODAY) <= 7 && <Button variant="secondary" onClick={() => setReview(true)}><PencilLine className="w-4 h-4 shrink-0" />{t('Edit review')}</Button>}
                <Button variant="ghost" onClick={() => nav(`/vendor/${v.id}?tab=ulasan`)}>{t('View on vendor profile')}</Button>
              </>
            ) : (
              <>
                <span className="w-full text-base font-semibold">{t('How was {vendor}?', { vendor: v.name })}</span>
                <p className="w-full text-sm text-body">{t('Your event wrapped up on {date}. Your review will be badged "Booked via WEEV" and helps other couples.', { date: fmtDate(b.date) })}</p>
                <Button block onClick={() => setReview(true)}><Star className="w-4 h-4 shrink-0" />{t('Write a review')}</Button>
                <Button variant="ghost" onClick={() => setReport(true)}><Flag className="w-4 h-4 shrink-0" />{t('Event not completed? Report')}</Button>
              </>
            )}
          </div>
        )}

        {step !== undefined && (
          <ol aria-label={t('Booking status')} className="w-full flex flex-row items-start">
            {STEPS.map((l, i) => (
              <li key={l} className="flex-1 min-w-0 flex flex-col items-center gap-1.5 text-center">
                <span className={cx('w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-bold', i < step || st === 'completed' || st === 'reviewed' ? 'bg-hijau text-white' : i === step ? 'border-[1.5px] border-hijau text-hijau bg-surface' : 'border-[1.5px] border-line2 text-muted bg-surface')}>
                  {i < step ? <Check className="w-4 h-4 shrink-0" /> : i + 1}
                </span>
                <span className={cx('w-full text-xs font-semibold', i <= step ? 'text-ink' : 'text-muted')}>{t(l)}</span>
              </li>
            ))}
          </ol>
        )}

        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card text-sm">
          {[[t('Package'), pkg.name], [t('Event date'), fmtDate(b.date, true)], [t('Total'), rm(b.total)], [t('Sent'), fmtDate(b.createdAt)], ...(b.note ? [[t('Note'), b.note]] : []), ...(b.cancelReason ? [[st === 'declined' ? t('Decline reason') : t('Cancel reason'), t(b.cancelReason)]] : [])].map(([k, val]) => (
            <div key={k} className="w-full flex flex-row items-start gap-3"><span className="w-[110px] shrink-0 text-muted">{k}</span><span className="flex-1 min-w-0 font-medium num">{val}</span></div>
          ))}
        </div>

        {(st === 'confirmed' || st === 'completed' || st === 'reviewed') && (
          <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
            <h2 className="w-full text-base font-semibold">{t('Payments')}</h2>
            <div className="w-full flex flex-row items-center gap-3 p-3.5 rounded-xl bg-sunk">
              <span className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center bg-hijau text-white"><Lock className="w-4 h-4 shrink-0" /></span>
              <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                <span className="w-full text-sm font-semibold">{t('WEEV booking fee · date locked')}</span>
                <span className="w-full text-sm text-body">{fee.paidAt ? `${t('Paid {date}', { date: fmtDate(fee.paidAt) })}${fee.method ? ` · ${t(fee.method)}` : ''}` : t('Paid')}</span>
                {fee.refundedAt && <Pill tone="hijau"><Check className="w-3.5 h-3.5 shrink-0" />{t('Refunded {date}', { date: fmtDate(fee.refundedAt) })}</Pill>}
              </div>
              <span className="w-fit text-sm font-bold num">{rm(fee.amount)}</span>
            </div>
            <Button variant="secondary" onClick={() => setReceipt(true)}><ReceiptText className="w-4 h-4 shrink-0" />{t('View receipt')}</Button>
            {b.payments.length > 0 && <>
              <Divider />
              <div className="w-full flex flex-col gap-1">
                <h3 className="w-full text-[15px] font-semibold">{t('Pay {vendor} directly', { vendor: v.name })}</h3>
                <p className="w-full text-sm text-body">{t("WEEV doesn't hold these. Pay the vendor, then record it here so you both have a record.")}</p>
              </div>
              <div className="w-full flex flex-col gap-1 p-3.5 rounded-xl border border-line text-sm">
                <span className="w-full flex flex-row items-center gap-1.5 text-xs font-semibold text-hijau"><BadgeCheck className="w-4 h-4 shrink-0" />{t('Registered business account · verified by WEEV')}</span>
                <span className="w-full font-semibold">{acct.holder}</span>
                <span className="w-full flex flex-row items-center gap-2"><span className="flex-1 min-w-0 text-body num">{acct.bank} · {acct.number}</span>
                  <button onClick={() => navigator.clipboard?.writeText(acct.number.replace(/ /g, '')).then(() => toast(t('Account number copied')), () => toast(t("Couldn't copy. Note it down instead."), 'info'))} className="min-h-11 px-2 -mr-2 text-sm font-semibold text-hijau underline">{t('Copy')}</button></span>
                <span className="w-full text-sm text-body">{t('Pay only this account. If anyone sends you a different one, report it.')}</span>
              </div>
              {b.payments.map((p, i) => (
                <div key={p.label} className="w-full flex flex-col gap-2.5">
                  {i > 0 && <Divider />}
                  <div className="w-full flex flex-row items-center gap-3">
                    <span className={cx('w-8 h-8 shrink-0 rounded-full flex items-center justify-center', p.paidAt ? 'bg-hijau text-white' : 'bg-kertas border border-line2 text-muted')}>{p.paidAt ? <Check className="w-4 h-4 shrink-0" /> : <span className="text-xs font-bold">{i + 1}</span>}</span>
                    <div className="flex-1 min-w-0 flex flex-col gap-1">
                      <span className="w-full text-sm font-semibold">{t(p.label)}</span>
                      <span className="w-full text-sm text-body">{p.paidAt ? `${t('You paid {date}', { date: fmtDate(p.paidAt) })}${p.method ? ` · ${t(p.method)}` : ''}` : t('Due by {date}', { date: fmtDate(p.due) })}</span>
                      {p.paidAt && (p.vendorConfirmedAt
                        ? <Pill tone="hijau"><Check className="w-3.5 h-3.5 shrink-0" />{t('{vendor} confirmed', { vendor: v.name })}</Pill>
                        : <Pill tone="muted"><Hourglass className="w-3.5 h-3.5 shrink-0" />{t('Waiting for {vendor} to confirm', { vendor: v.name })}</Pill>)}
                      {!p.paidAt && p.due < TODAY && <Pill tone="amaran"><TriangleAlert className="w-3.5 h-3.5 shrink-0" />{t('Overdue by {days}', { days: days(daysBetween(p.due, TODAY)) })}</Pill>}
                    </div>
                    <span className="w-fit text-sm font-bold num">{rm(p.amount)}</span>
                  </div>
                  {st === 'confirmed' && i === nextDue && <Button variant={p.due < TODAY ? 'primary' : 'secondary'} onClick={() => setMark(i)}><Banknote className="w-4 h-4 shrink-0" />{t("I've paid {vendor}", { vendor: v.name })}</Button>}
                </div>
              ))}
            </>}
            <Button variant="ghost" onClick={() => nav('/tabung')}><PiggyBank className="w-4 h-4 shrink-0" />{t('See your savings plan')}</Button>
          </div>
        )}

        {['confirmed', 'completed'].includes(st) && <MoneyFaq b={b} vendorName={v.name} />}
        {st === 'confirmed' && <Button variant="ghost" onClick={() => setReport(true)}><Flag className="w-4 h-4 shrink-0" />{t('Report a problem with {vendor}', { vendor: v.name })}</Button>}

        {remindFor && (
          <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
            <h2 className="w-full flex flex-row items-center gap-2 text-base font-semibold"><BellRing className="w-5 h-5 shrink-0 text-hijau" /><span className="flex-1 min-w-0">{t('Reminders · {label}', { label: remindFor.label })}</span></h2>
            <p className="w-full text-sm text-body">{t("We'll remind you on WhatsApp before {date}.", { date: fmtDate(remindFor.due) })}</p>
            {reminders(remindFor.due).map(m => (
              <div key={m.days} className="w-full flex flex-row items-center gap-3 text-sm">
                <span className={cx('w-6 h-6 shrink-0 rounded-full flex items-center justify-center', m.sent ? 'bg-hijau text-white' : 'border-[1.5px] border-line2 bg-surface')}>{m.sent && <Check className="w-3.5 h-3.5 shrink-0" />}</span>
                <span className="flex-1 min-w-0">{t(m.days === 1 ? '{n} day before · {date}' : '{n} days before · {date}', { n: m.days, date: fmtDate(m.at) })}</span>
                <span className={cx('w-fit text-xs font-semibold', m.sent ? 'text-hijau' : 'text-muted')}>{m.sent ? t('Sent') : t('Upcoming')}</span>
              </div>
            ))}
          </div>
        )}

        {demo && st === 'requested' && (
          <div className="w-full flex flex-col gap-2 p-4 rounded-xl border border-dashed border-line2">
            <span className="w-full flex flex-row items-center gap-1.5 text-xs font-semibold text-muted"><Sparkles className="w-3.5 h-3.5 shrink-0" />{t('Demo only')}</span>
            <Button variant="secondary" onClick={simulateAccept}><CircleCheckBig className="w-4 h-4 shrink-0" />{t('Simulate: vendor accepts')}</Button>
          </div>
        )}

        <div className="w-full flex flex-row gap-3">
          <Button variant="secondary" block onClick={() => nav(`/mesej/${v.id}`)}><MessageCircle className="w-4 h-4 shrink-0" />{t('Message vendor')}</Button>
          {['requested', 'accepted', 'deposit_due', 'confirmed'].includes(st) && <Button variant="danger" block onClick={() => setCancel(true)}>{t('Cancel booking')}</Button>}
        </div>
      </div>
      <PaySheet b={b} vendorName={v.name} open={pay} onClose={() => setPay(false)} />
      <ReceiptSheet b={b} vendorName={v.name} packageName={pkg.name} open={receipt} onClose={() => setReceipt(false)} />
      <ReportSheet bookingId={b.id} vendorName={v.name} feePaid={!!fee.paidAt} open={report} onClose={() => setReport(false)} />
      <MarkPaidSheet b={b} idx={mark ?? 0} vendorName={v.name} open={mark !== null} onClose={() => setMark(null)} />
      <ReviewSheet b={b} v={v} existing={mine} open={review} onClose={() => setReview(false)} />
      <CancelSheet b={b} vendorName={v.name} open={cancel} onClose={() => setCancel(false)} />
    </div>
  );
}
