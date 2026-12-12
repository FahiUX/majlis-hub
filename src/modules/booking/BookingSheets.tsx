import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle, Banknote, Copy, CreditCard, Info, Landmark, Loader2, MessageCircle,
  ReceiptText, ShieldCheck, TriangleAlert, Wallet,
} from 'lucide-react';
import { useStore, TODAY, addDays, daysBetween } from '../../store';
import { BOOKING_FEE_PCT, feeOf, refundToday } from './money';
import { useRoute } from '../../router';
import { usePrefs } from '../../prefs';
import { SUPPORT, waLink } from '../../support';
import type { Booking } from '../../data/types';
import { Button, Divider, Sheet, TempaPose, ThreadTie, cx, plural, fmtDate, rm } from '../../components/ui';

/* Payment model, option 1 (user decision 2026-12-11): the WEEV booking fee is the only money paid through WEEV.
 * It locks the date. Deposit and instalments go straight to the vendor; WEEV only tracks them and reminds. */

export const FPX_FEE = 1;

/* labels stay English in storage (fee.method); translated on display with t() */
const METHODS = [
  { id: 'fpx', label: 'FPX online banking', sub: 'RM 1 transaction fee · Maybank2u, CIMB, Bank Islam…', subT: true, Icon: Landmark },
  { id: 'kad', label: 'Debit / credit card', sub: 'Visa, Mastercard', subT: false, Icon: CreditCard },
  { id: 'ewallet', label: 'e-Wallet', sub: "Touch 'n Go, GrabPay, Boost", subT: false, Icon: Wallet },
];

const FPX_BANKS = ['Maybank2u', 'CIMB Clicks', 'Public Bank', 'RHB Now', 'Bank Islam', 'Hong Leong Connect', 'AmOnline', 'Bank Rakyat'];

export const feeReceiptOf = (b: Booking) => feeOf(b).receiptId ?? `WEEV-${b.id.replace(/[^A-Za-z0-9]/g, '').toUpperCase()}-F`;

/** Lock your date: pay the WEEV booking fee (the only payment made through WEEV) */
export function PaySheet({ b, vendorName, open, onClose }: { b: Booking; vendorName?: string; open: boolean; onClose: () => void }) {
  const { set, toast } = useStore();
  const { t } = usePrefs();
  const vn = vendorName ?? t('the vendor');
  const r = useRoute();
  const [method, setMethod] = useState('fpx');
  const [bank, setBank] = useState(FPX_BANKS[0]);
  const [phase, setPhase] = useState<'pick' | 'busy' | 'fail' | 'ok'>('pick');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => { if (open) setPhase('pick'); else window.clearTimeout(timer.current); }, [open]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const fee = feeOf(b);
  const fpx = method === 'fpx' ? FPX_FEE : 0;
  const grand = fee.amount + fpx;
  const methodLabel = method === 'fpx' ? `FPX · ${bank}` : METHODS.find(m => m.id === method)!.label;
  const receiptId = feeReceiptOf(b);
  const deposit = b.payments[0];

  const go = () => {
    setPhase('busy');
    timer.current = window.setTimeout(() => {
      if (r.q.get('fail') === '1') return setPhase('fail');
      // the deposit to the vendor is due no sooner than 14 days after the fee (user test: "2 days later"), never after the event
      const depDue = (d: string) => { const t = addDays(TODAY, 14); const ev = addDays(b.date, -1); const next = b.payments[1]?.due; const cap = next && next < ev ? next : ev; return d > t ? d : t < cap ? t : cap; };
      set(p => ({ bookings: p.bookings.map(x => x.id !== b.id ? x : { ...x, status: 'confirmed', fee: { amount: fee.amount, paidAt: TODAY, method: methodLabel, fpxFee: fpx, receiptId },
        payments: x.payments.map((y, i) => (i === 0 && !y.paidAt ? { ...y, due: depDue(y.due) } : y)) }) }));
      setPhase('ok');
      toast(t('Booking fee paid. Your date is locked.'));
    }, 1200);
  };

  if (phase === 'ok') return (
    <Sheet open={open} onClose={onClose} title={t('Your date is locked')}
      footer={<Button block onClick={onClose}>{t('Done')}</Button>}>
      <div className="w-full flex flex-col items-center gap-3 text-center">
        <TempaPose pose="party-popper" size="lg" />
        <ThreadTie />
        <p className="w-full text-base font-semibold">{t('{date} is now locked in with {vendor}', { date: fmtDate(b.date), vendor: vn })}</p>
      </div>
      {deposit && (
        <div className="w-full flex flex-row items-start gap-2.5 p-4 rounded-xl bg-sunk text-sm text-body">
          <Banknote className="w-4 h-4 mt-0.5 shrink-0 text-hijau" />
          <span className="flex-1 min-w-0"><b className="text-ink">{t('Next:')}</b> {t('pay the {amount} deposit straight to {vendor} by {date}, then tap "I\'ve paid" in your schedule.', { amount: rm(deposit.amount), vendor: vn, date: fmtDate(deposit.due) })}</span>
        </div>
      )}
    </Sheet>
  );

  return (
    <Sheet open={open} onClose={onClose} title={t('Lock your date')}
      footer={
        <Button block onClick={go} disabled={phase === 'busy'}>
          {phase === 'busy' ? <><Loader2 className="w-4 h-4 shrink-0 animate-spin" />{method === 'fpx' ? t('Connecting to {bank}…', { bank }) : t('Connecting to payment gateway…')}</> : t('Pay {amount}', { amount: rm(grand) })}
        </Button>
      }>
      <div className="w-full flex flex-row items-start gap-2.5 p-3.5 rounded-xl bg-sunk text-sm text-body">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-hijau" />
        <span className="flex-1 min-w-0"><b className="text-ink">{t('This is the only payment made through WEEV.')}</b> {t('Your deposit and the rest are paid straight to {vendor}.', { vendor: vn })}</span>
      </div>
      <p className="w-full text-sm text-body"><b className="text-ink">{t('Before you pay:')}</b> {t("the booking fee is refunded in full if {vendor} cancels or doesn't show up. It isn't refunded if you cancel.", { vendor: vn })}</p>

      {phase === 'fail' && (
        <div role="alert" className="w-full flex flex-row items-center gap-2 p-4 rounded-xl bg-bahaya-50 text-sm font-semibold text-bahaya">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="flex-1 min-w-0">{t('Payment failed. No charges were made. Your date is still held, so please try again.')}</span>
        </div>
      )}

      <div role="radiogroup" aria-label={t('Payment method')} className="w-full flex flex-col gap-2">
        {METHODS.map(({ id, label, sub, subT, Icon }) => (
          <label key={id} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-xl border cursor-pointer', method === id ? 'border-2 border-hijau bg-pucuk-50' : 'border-line bg-surface')}>
            <input type="radio" name="method" checked={method === id} onChange={() => setMethod(id)} className="w-5 h-5 shrink-0 accent-hijau" />
            <Icon className="w-5 h-5 shrink-0 text-hijau" />
            <span className="flex-1 min-w-0 flex flex-col">
              <span className="w-full text-sm font-semibold">{t(label)}</span>
              <span className="w-full text-xs text-muted">{subT ? t(sub) : sub}</span>
            </span>
          </label>
        ))}
      </div>

      {method === 'fpx' && (
        <label className="w-full flex flex-col gap-1.5">
          <span className="w-full text-[13px] font-semibold">{t('Choose FPX bank')}</span>
          <select value={bank} onChange={e => setBank(e.target.value)} className="w-full px-3.5 py-3 bg-surface rounded-[10px] text-[15px] font-medium field">
            {FPX_BANKS.map(bk => <option key={bk} value={bk}>{bk}</option>)}
          </select>
        </label>
      )}

      <div className="w-full flex flex-col gap-2 p-4 rounded-xl bg-sunk text-sm">
        <div className="w-full flex flex-row items-center justify-between gap-3"><span className="text-muted">{t('WEEV booking fee ({pct}% of {total})', { pct: BOOKING_FEE_PCT, total: rm(b.total) })}</span><span className="font-semibold num">{rm(fee.amount)}</span></div>
        <div className="w-full flex flex-row items-center justify-between"><span className="text-muted">{t('Online banking fee (FPX)')}</span><span className="font-semibold num">{fpx > 0 ? rm(fpx) : t('Free')}</span></div>
        <Divider />
        <div className="w-full flex flex-row items-center justify-between text-base"><span className="font-bold">{t('Total now')}</span><span className="font-bold text-hijau num">{rm(grand)}</span></div>
      </div>
    </Sheet>
  );
}

/** WEEV receipt for the booking fee (the only payment WEEV takes) */
export function ReceiptSheet({ b, vendorName, packageName, open, onClose }: { b: Booking; vendorName: string; packageName: string; open: boolean; onClose: () => void }) {
  const { toast } = useStore();
  const { t } = usePrefs();
  const fee = feeOf(b);
  if (!fee.paidAt) return null;
  const fpx = fee.fpxFee ?? 0;
  const receiptId = feeReceiptOf(b);
  const rows: [string, string][] = [
    [t('Vendor'), vendorName], [t('Package'), packageName], [t('Booking no.'), b.id], [t('Event date'), fmtDate(b.date, true)],
    [t('Paid on'), fmtDate(fee.paidAt)], [t('Payment method'), t(fee.method ?? 'FPX · Online banking')],
  ];
  const copy = () => {
    navigator.clipboard?.writeText([t('WEEV RECEIPT · {id}', { id: receiptId }), ...rows.map(([k, v]) => `${k}: ${v}`), t('Booking fee: {amount}', { amount: rm(fee.amount) }), ...(fpx ? [t('FPX fee: {amount}', { amount: rm(fpx) })] : []), t('Total paid to WEEV: {amount}', { amount: rm(fee.amount + fpx) })].join('\n'))
      .then(() => toast(t('Receipt copied')), () => toast(t("Couldn't copy. Take a screenshot instead."), 'info'));
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('Booking fee receipt')}
      footer={<><Button variant="secondary" block onClick={copy}><Copy className="w-4 h-4 shrink-0" />{t('Copy')}</Button><Button block onClick={onClose}>{t('Close')}</Button></>}>
      <div className="w-full flex flex-col gap-3 p-4 rounded-xl bg-sunk">
        <span className="w-full flex flex-row items-center gap-2 text-sm font-bold text-hijau"><ReceiptText className="w-4 h-4 shrink-0" />{receiptId}</span>
        <Divider />
        <div className="w-full flex flex-col gap-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="w-full flex flex-row items-start gap-3"><span className="w-[116px] shrink-0 text-muted">{k}</span><span className="flex-1 min-w-0 font-medium text-right num">{v}</span></div>
          ))}
        </div>
        <Divider />
        <div className="w-full flex flex-col gap-1.5 text-sm">
          <div className="w-full flex flex-row justify-between"><span className="text-muted">{t('WEEV booking fee')}</span><span className="font-semibold num">{rm(fee.amount)}</span></div>
          {fpx > 0 && <div className="w-full flex flex-row justify-between"><span className="text-muted">{t('Online banking fee (FPX)')}</span><span className="font-semibold num">{rm(fpx)}</span></div>}
          <div className="w-full flex flex-row justify-between text-base pt-1"><span className="font-bold">{t('Total paid to WEEV')}</span><span className="font-bold text-hijau num">{rm(fee.amount + fpx)}</span></div>
        </div>
      </div>
      <p className="w-full text-sm text-body">{t("Deposits and instalments are paid to {vendor} directly, so they don't appear on this receipt.", { vendor: vendorName })}</p>
    </Sheet>
  );
}

/* stored English in payment.method; translated on display */
const DIRECT_METHODS = ['Bank transfer', 'DuitNow', 'Cash', 'Other'];

/** customer records an instalment paid straight to the vendor; the vendor then confirms receipt on their side */
export function MarkPaidSheet({ b, idx, vendorName, open, onClose }: { b: Booking; idx: number; vendorName: string; open: boolean; onClose: () => void }) {
  const { set, toast } = useStore();
  const { t } = usePrefs();
  const [how, setHow] = useState(DIRECT_METHODS[0]);
  useEffect(() => { if (open) setHow(DIRECT_METHODS[0]); }, [open]);
  const pay = b.payments[idx];
  if (!pay) return null;
  const save = () => {
    set(p => ({ bookings: p.bookings.map(x => x.id !== b.id ? x : { ...x, payments: x.payments.map((y, i) => (i === idx ? { ...y, paidAt: TODAY, method: how } : y)) }) }));
    toast(t("Marked as paid. We've asked {vendor} to confirm.", { vendor: vendorName }));
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('Did you pay the {label}?', { label: t(pay.label).toLowerCase() })}
      footer={<><Button variant="secondary" block onClick={onClose}>{t('Not yet')}</Button><Button block onClick={save}>{t("I've paid {amount}", { amount: rm(pay.amount) })}</Button></>}>
      <p className="w-full text-sm text-body">{t('Pay {amount} to {vendor} directly, then record it here. {vendor} confirms they received it, so you both have a record.', { amount: rm(pay.amount), vendor: vendorName })}</p>
      <div role="radiogroup" aria-label={t('How did you pay?')} className="w-full flex flex-row flex-wrap gap-2">
        {DIRECT_METHODS.map(m => (
          <label key={m} className={cx('min-h-11 px-4 flex items-center rounded-full border text-sm font-semibold cursor-pointer', how === m ? 'border-2 border-hijau bg-pucuk-50' : 'border-line2 bg-surface')}>
            <input type="radio" name="how" checked={how === m} onChange={() => setHow(m)} className="sr-only" />{t(m)}
          </label>
        ))}
      </div>
      <div className="w-full flex flex-row items-start gap-2.5 p-3.5 rounded-xl bg-amaran-50 text-sm text-body">
        <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-amaran" />
        <span className="flex-1 min-w-0">{t('Only pay the registered business account shown on this booking. Never pay a different account sent to you in chat.')}</span>
      </div>
    </Sheet>
  );
}

const PROBLEMS = ["Vendor didn't show up / cancelled on me", 'Asked me to pay a different account', 'Service not what was agreed', 'Something else'];

/** report a vendor problem; the WEEV team reviews it (admin queue). The booking fee refund is done from admin. */
export function ReportSheet({ bookingId, vendorName, feePaid, open, onClose }: { bookingId: string; vendorName: string; feePaid: boolean; open: boolean; onClose: () => void }) {
  const { toast } = useStore();
  const { t } = usePrefs();
  const [why, setWhy] = useState('');
  useEffect(() => { if (open) setWhy(''); }, [open]);
  const send = () => { toast(t('Report sent. Our team will contact you within 24 hours.')); onClose(); };
  return (
    <Sheet open={open} onClose={onClose} title={t('Report a problem with {vendor}', { vendor: vendorName })}
      footer={<><Button variant="secondary" block onClick={onClose}>{t('Back')}</Button><Button block disabled={!why} onClick={send}>{why ? t('Send report') : t('Pick a reason')}</Button></>}>
      <div role="radiogroup" aria-label={t('What happened?')} className="w-full flex flex-col gap-2">
        {PROBLEMS.map(rs => (
          <label key={rs} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-xl border cursor-pointer', why === rs ? 'border-2 border-hijau bg-pucuk-50' : 'border-line bg-surface')}>
            <input type="radio" name="problem" checked={why === rs} onChange={() => setWhy(rs)} className="w-5 h-5 shrink-0 accent-hijau" />
            <span className="flex-1 min-w-0 text-[15px]">{t(rs)}</span>
          </label>
        ))}
      </div>
      <div className="w-full flex flex-col gap-1.5 p-4 rounded-xl bg-sunk text-[15px] leading-6 text-body">
        <span className="font-semibold text-ink">{t('What WEEV does')}</span>
        <span>{t('We contact you and {vendor} within 24 hours.', { vendor: vendorName })}{feePaid ? ' ' + t("If the vendor didn't show or cancelled, your booking fee is refunded in full.") : ''}</span>
        <span>{t("Your deposit was paid to {vendor} directly, so WEEV can't refund it. We help you claim it back with your payment record, and vendors who don't deliver are suspended from WEEV.", { vendor: vendorName })}</span>
      </div>
      <a href={waLink(t('Hi WEEV, I need help with booking {id}.', { id: bookingId }))} target="_blank" rel="noreferrer" className="w-full min-h-11 flex flex-row items-center gap-3 p-3.5 rounded-xl border border-line bg-surface text-sm">
        <MessageCircle className="w-5 h-5 shrink-0 text-hijau" />
        <span className="flex-1 min-w-0 flex flex-col">
          <span className="w-full font-semibold">{t('Need help now? WhatsApp WEEV')}</span>
          <span className="w-full text-xs text-muted num">{SUPPORT.whatsappLabel} · {t(SUPPORT.hours)}</span>
        </span>
      </a>
    </Sheet>
  );
}

const REASONS = ['Changed event date', 'Found another vendor', 'Over budget', 'Event cancelled', 'Other'];

export function CancelSheet({ b, vendorName, open, onClose }: { b: Booking; vendorName?: string; open: boolean; onClose: () => void }) {
  const { set, toast } = useStore();
  const { t } = usePrefs();
  const vn = vendorName ?? t('the vendor');
  const [why, setWhy] = useState('');
  const [more, setMore] = useState('');
  const toEvent = daysBetween(TODAY, b.date);
  const soon = toEvent <= 7;
  const { deposit, refund } = refundToday(b);
  const confirm = () => {
    set(p => ({ bookings: p.bookings.map(x => (x.id === b.id ? { ...x, status: 'cancelled', cancelReason: why === 'Other' ? more || why : why } : x)) }));
    toast(t('Booking cancelled'));
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('Cancel booking?')}
      footer={<><Button variant="secondary" block onClick={onClose}>{t('Keep booking')}</Button><Button variant="danger" block disabled={!why} onClick={confirm}>{why ? t('Cancel booking') : t('Pick a reason')}</Button></>}>
      {soon && (
        <div role="alert" className="w-full flex flex-row gap-2 p-4 rounded-xl bg-amaran-50 text-amaran">
          <TriangleAlert className="w-4 h-4 shrink-0" />
          <span className="flex-1 min-w-0 text-sm"><b>{t('Event is in {days}.', { days: plural(Math.max(0, toEvent), t('day'), t('days')) })}</b> <span className="text-body">{t('The vendor may have already turned down other bookings for this date. Consider talking to them first.')}</span></span>
        </div>
      )}
      {(deposit > 0 || feeOf(b).paidAt) && (
        <div className="w-full flex flex-col gap-1.5 p-4 rounded-xl bg-amaran-50 text-sm">
          {deposit > 0 && <>
            <span className="w-full font-semibold text-amaran">{t('Deposit of {amount} paid to {vendor}', { amount: rm(deposit), vendor: vn })}</span>
            <span className="w-full text-body">{t("{vendor}'s policy: cancel more than 60 days before the event and they refund you {amount} directly. Less than 60 days, no refund. They keep the rest for holding your date.", { vendor: vn, amount: rm(Math.round(deposit / 2)) })}</span>
            <span className="w-full font-semibold num">{t('If cancelled today: {amount} back from {vendor}', { amount: rm(refund), vendor: vn })}</span>
          </>}
          {feeOf(b).paidAt && <span className="w-full text-body">{t("The WEEV booking fee of {amount} isn't refunded when you cancel.", { amount: rm(feeOf(b).amount) })}</span>}
        </div>
      )}
      <div role="radiogroup" aria-label={t('Cancellation reason')} className="w-full flex flex-col gap-2">
        {REASONS.map(rs => (
          <label key={rs} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-xl border cursor-pointer', why === rs ? 'border-2 border-hijau bg-pucuk-50' : 'border-line bg-surface')}>
            <input type="radio" name="why" checked={why === rs} onChange={() => setWhy(rs)} className="w-5 h-5 shrink-0 accent-hijau" />
            <span className="flex-1 min-w-0 text-sm">{t(rs)}</span>
          </label>
        ))}
      </div>
      {why === 'Other' && (
        <textarea value={more} onChange={e => setMore(e.target.value)} rows={3} aria-label={t('Other reason')} placeholder={t('Tell us why')}
          className="w-full px-3.5 py-3 bg-surface rounded-[10px] text-[15px] resize-none field" />
      )}
    </Sheet>
  );
}
