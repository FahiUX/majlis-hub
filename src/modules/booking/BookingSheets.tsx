import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle, Banknote, Copy, CreditCard, Info, Landmark, Loader2,
  ReceiptText, ShieldCheck, TriangleAlert, Wallet,
} from 'lucide-react';
import { useStore, TODAY, addDays, daysBetween } from '../../store';
import { BOOKING_FEE_PCT, feeOf, refundToday } from './money';
import { useRoute } from '../../router';
import type { Booking } from '../../data/types';
import { Button, Divider, Sheet, TempaPose, ThreadTie, cx, plural, fmtDate, rm } from '../../components/ui';

/* Payment model, option 1 (user decision 2026-12-11): the WEEV booking fee is the only money paid through WEEV.
 * It locks the date. Deposit and instalments go straight to the vendor; WEEV only tracks them and reminds. */

export const FPX_FEE = 1;

const METHODS = [
  { id: 'fpx', label: 'FPX online banking', sub: 'RM 1 transaction fee · Maybank2u, CIMB, Bank Islam…', Icon: Landmark },
  { id: 'kad', label: 'Debit / credit card', sub: 'Visa, Mastercard', Icon: CreditCard },
  { id: 'ewallet', label: 'e-Wallet', sub: "Touch 'n Go, GrabPay, Boost", Icon: Wallet },
];

const FPX_BANKS = ['Maybank2u', 'CIMB Clicks', 'Public Bank', 'RHB Now', 'Bank Islam', 'Hong Leong Connect', 'AmOnline', 'Bank Rakyat'];

export const feeReceiptOf = (b: Booking) => feeOf(b).receiptId ?? `WEEV-${b.id.replace(/[^A-Za-z0-9]/g, '').toUpperCase()}-F`;

/** Lock your date: pay the WEEV booking fee (the only payment made through WEEV) */
export function PaySheet({ b, vendorName = 'the vendor', open, onClose }: { b: Booking; vendorName?: string; open: boolean; onClose: () => void }) {
  const { set, toast } = useStore();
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
      toast('Booking fee paid. Your date is locked.');
    }, 1200);
  };

  if (phase === 'ok') return (
    <Sheet open={open} onClose={onClose} title="Your date is locked"
      footer={<Button block onClick={onClose}>Done</Button>}>
      <div className="w-full flex flex-col items-center gap-3 text-center">
        <TempaPose pose="party-popper" size="lg" />
        <ThreadTie />
        <p className="w-full text-base font-semibold">{fmtDate(b.date)} is now locked in with {vendorName}</p>
      </div>
      {deposit && (
        <div className="w-full flex flex-row items-start gap-2.5 p-4 rounded-xl bg-sunk text-sm text-body">
          <Banknote className="w-4 h-4 mt-0.5 shrink-0 text-hijau" />
          <span className="flex-1 min-w-0"><b className="text-ink">Next:</b> pay the {rm(deposit.amount)} deposit straight to {vendorName} by {fmtDate(deposit.due)}, then tap "I've paid" in your schedule.</span>
        </div>
      )}
    </Sheet>
  );

  return (
    <Sheet open={open} onClose={onClose} title="Lock your date"
      footer={
        <Button block onClick={go} disabled={phase === 'busy'}>
          {phase === 'busy' ? <><Loader2 className="w-4 h-4 shrink-0 animate-spin" />Connecting to {method === 'fpx' ? bank : 'payment gateway'}…</> : `Pay ${rm(grand)}`}
        </Button>
      }>
      <div className="w-full flex flex-row items-start gap-2.5 p-3.5 rounded-xl bg-sunk text-sm text-body">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-hijau" />
        <span className="flex-1 min-w-0">This is the <b className="text-ink">only payment made through WEEV</b>. Your deposit and the rest are paid straight to {vendorName}.</span>
      </div>
      <p className="w-full text-sm text-body"><b className="text-ink">Before you pay:</b> the booking fee is refunded in full if {vendorName} cancels or doesn't show up. It isn't refunded if you cancel.</p>

      {phase === 'fail' && (
        <div role="alert" className="w-full flex flex-row items-center gap-2 p-4 rounded-xl bg-bahaya-50 text-sm font-semibold text-bahaya">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="flex-1 min-w-0">Payment failed. No charges were made. Your date is still held, so please try again.</span>
        </div>
      )}

      <div role="radiogroup" aria-label="Payment method" className="w-full flex flex-col gap-2">
        {METHODS.map(({ id, label, sub, Icon }) => (
          <label key={id} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-xl border cursor-pointer', method === id ? 'border-2 border-hijau bg-pucuk-50' : 'border-line bg-surface')}>
            <input type="radio" name="method" checked={method === id} onChange={() => setMethod(id)} className="w-5 h-5 shrink-0 accent-hijau" />
            <Icon className="w-5 h-5 shrink-0 text-hijau" />
            <span className="flex-1 min-w-0 flex flex-col">
              <span className="w-full text-sm font-semibold">{label}</span>
              <span className="w-full text-xs text-muted">{sub}</span>
            </span>
          </label>
        ))}
      </div>

      {method === 'fpx' && (
        <label className="w-full flex flex-col gap-1.5">
          <span className="w-full text-[13px] font-semibold">Choose FPX bank</span>
          <select value={bank} onChange={e => setBank(e.target.value)} className="w-full px-3.5 py-3 bg-surface rounded-[10px] text-[15px] font-medium field">
            {FPX_BANKS.map(bk => <option key={bk} value={bk}>{bk}</option>)}
          </select>
        </label>
      )}

      <div className="w-full flex flex-col gap-2 p-4 rounded-xl bg-sunk text-sm">
        <div className="w-full flex flex-row items-center justify-between gap-3"><span className="text-muted">WEEV booking fee ({BOOKING_FEE_PCT}% of {rm(b.total)})</span><span className="font-semibold num">{rm(fee.amount)}</span></div>
        <div className="w-full flex flex-row items-center justify-between"><span className="text-muted">Online banking fee (FPX)</span><span className="font-semibold num">{fpx > 0 ? rm(fpx) : 'Free'}</span></div>
        <Divider />
        <div className="w-full flex flex-row items-center justify-between text-base"><span className="font-bold">Total now</span><span className="font-bold text-hijau num">{rm(grand)}</span></div>
      </div>
    </Sheet>
  );
}

/** WEEV receipt for the booking fee (the only payment WEEV takes) */
export function ReceiptSheet({ b, vendorName, packageName, open, onClose }: { b: Booking; vendorName: string; packageName: string; open: boolean; onClose: () => void }) {
  const { toast } = useStore();
  const fee = feeOf(b);
  if (!fee.paidAt) return null;
  const fpx = fee.fpxFee ?? 0;
  const receiptId = feeReceiptOf(b);
  const rows: [string, string][] = [
    ['Vendor', vendorName], ['Package', packageName], ['Booking no.', b.id], ['Event date', fmtDate(b.date, true)],
    ['Paid on', fmtDate(fee.paidAt)], ['Payment method', fee.method ?? 'FPX · Online banking'],
  ];
  const copy = () => {
    navigator.clipboard?.writeText([`WEEV RECEIPT · ${receiptId}`, ...rows.map(([k, v]) => `${k}: ${v}`), `Booking fee: ${rm(fee.amount)}`, ...(fpx ? [`FPX fee: ${rm(fpx)}`] : []), `Total paid to WEEV: ${rm(fee.amount + fpx)}`].join('\n'))
      .then(() => toast('Receipt copied'), () => toast("Couldn't copy. Take a screenshot instead.", 'info'));
  };
  return (
    <Sheet open={open} onClose={onClose} title="Booking fee receipt"
      footer={<><Button variant="secondary" block onClick={copy}><Copy className="w-4 h-4 shrink-0" />Copy</Button><Button block onClick={onClose}>Close</Button></>}>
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
          <div className="w-full flex flex-row justify-between"><span className="text-muted">WEEV booking fee</span><span className="font-semibold num">{rm(fee.amount)}</span></div>
          {fpx > 0 && <div className="w-full flex flex-row justify-between"><span className="text-muted">Online banking fee (FPX)</span><span className="font-semibold num">{rm(fpx)}</span></div>}
          <div className="w-full flex flex-row justify-between text-base pt-1"><span className="font-bold">Total paid to WEEV</span><span className="font-bold text-hijau num">{rm(fee.amount + fpx)}</span></div>
        </div>
      </div>
      <p className="w-full text-sm text-body">Deposits and instalments are paid to {vendorName} directly, so they don't appear on this receipt.</p>
    </Sheet>
  );
}

const DIRECT_METHODS = ['Bank transfer', 'DuitNow', 'Cash', 'Other'];

/** customer records an instalment paid straight to the vendor; the vendor then confirms receipt on their side */
export function MarkPaidSheet({ b, idx, vendorName, open, onClose }: { b: Booking; idx: number; vendorName: string; open: boolean; onClose: () => void }) {
  const { set, toast } = useStore();
  const [how, setHow] = useState(DIRECT_METHODS[0]);
  useEffect(() => { if (open) setHow(DIRECT_METHODS[0]); }, [open]);
  const pay = b.payments[idx];
  if (!pay) return null;
  const save = () => {
    set(p => ({ bookings: p.bookings.map(x => x.id !== b.id ? x : { ...x, payments: x.payments.map((y, i) => (i === idx ? { ...y, paidAt: TODAY, method: how } : y)) }) }));
    toast(`Marked as paid. We've asked ${vendorName} to confirm.`);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={`Did you pay the ${pay.label.toLowerCase()}?`}
      footer={<><Button variant="secondary" block onClick={onClose}>Not yet</Button><Button block onClick={save}>I've paid {rm(pay.amount)}</Button></>}>
      <p className="w-full text-sm text-body">Pay {rm(pay.amount)} to {vendorName} directly, then record it here. {vendorName} confirms they received it, so you both have a record.</p>
      <div role="radiogroup" aria-label="How did you pay?" className="w-full flex flex-row flex-wrap gap-2">
        {DIRECT_METHODS.map(m => (
          <label key={m} className={cx('min-h-11 px-4 flex items-center rounded-full border text-sm font-semibold cursor-pointer', how === m ? 'border-2 border-hijau bg-pucuk-50' : 'border-line2 bg-surface')}>
            <input type="radio" name="how" checked={how === m} onChange={() => setHow(m)} className="sr-only" />{m}
          </label>
        ))}
      </div>
      <div className="w-full flex flex-row items-start gap-2.5 p-3.5 rounded-xl bg-amaran-50 text-sm text-body">
        <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-amaran" />
        <span className="flex-1 min-w-0">Only pay the registered business account shown on this booking. Never pay a different account sent to you in chat.</span>
      </div>
    </Sheet>
  );
}

const PROBLEMS = ["Vendor didn't show up / cancelled on me", 'Asked me to pay a different account', 'Service not what was agreed', 'Something else'];

/** report a vendor problem; the WEEV team reviews it (admin queue). The booking fee refund is done from admin. */
export function ReportSheet({ vendorName, feePaid, open, onClose }: { vendorName: string; feePaid: boolean; open: boolean; onClose: () => void }) {
  const { toast } = useStore();
  const [why, setWhy] = useState('');
  useEffect(() => { if (open) setWhy(''); }, [open]);
  const send = () => { toast('Report sent. Our team will contact you within 24 hours.'); onClose(); };
  return (
    <Sheet open={open} onClose={onClose} title={`Report a problem with ${vendorName}`}
      footer={<><Button variant="secondary" block onClick={onClose}>Back</Button><Button block disabled={!why} onClick={send}>{why ? 'Send report' : 'Pick a reason'}</Button></>}>
      <div role="radiogroup" aria-label="What happened?" className="w-full flex flex-col gap-2">
        {PROBLEMS.map(rs => (
          <label key={rs} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-xl border cursor-pointer', why === rs ? 'border-2 border-hijau bg-pucuk-50' : 'border-line bg-surface')}>
            <input type="radio" name="problem" checked={why === rs} onChange={() => setWhy(rs)} className="w-5 h-5 shrink-0 accent-hijau" />
            <span className="flex-1 min-w-0 text-[15px]">{rs}</span>
          </label>
        ))}
      </div>
      <div className="w-full flex flex-col gap-1.5 p-4 rounded-xl bg-sunk text-[15px] leading-6 text-body">
        <span className="font-semibold text-ink">What WEEV does</span>
        <span>We contact you and {vendorName} within 24 hours.{feePaid ? " If the vendor didn't show or cancelled, your booking fee is refunded in full." : ''}</span>
        <span>Your deposit was paid to {vendorName} directly, so WEEV can't refund it. We help you claim it back with your payment record, and vendors who don't deliver are suspended from WEEV.</span>
      </div>
    </Sheet>
  );
}

const REASONS = ['Changed event date', 'Found another vendor', 'Over budget', 'Event cancelled', 'Other'];

export function CancelSheet({ b, vendorName = 'the vendor', open, onClose }: { b: Booking; vendorName?: string; open: boolean; onClose: () => void }) {
  const { set, toast } = useStore();
  const [why, setWhy] = useState('');
  const [more, setMore] = useState('');
  const toEvent = daysBetween(TODAY, b.date);
  const soon = toEvent <= 7;
  const { deposit, refund } = refundToday(b);
  const confirm = () => {
    set(p => ({ bookings: p.bookings.map(x => (x.id === b.id ? { ...x, status: 'cancelled', cancelReason: why === 'Other' ? more || why : why } : x)) }));
    toast('Booking cancelled');
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Cancel booking?"
      footer={<><Button variant="secondary" block onClick={onClose}>Keep booking</Button><Button variant="danger" block disabled={!why} onClick={confirm}>{why ? 'Cancel booking' : 'Pick a reason'}</Button></>}>
      {soon && (
        <div role="alert" className="w-full flex flex-row gap-2 p-4 rounded-xl bg-amaran-50 text-amaran">
          <TriangleAlert className="w-4 h-4 shrink-0" />
          <span className="flex-1 min-w-0 text-sm"><b>Event is in {plural(Math.max(0, toEvent), 'day')}.</b> <span className="text-body">The vendor may have already turned down other bookings for this date. Consider talking to them first.</span></span>
        </div>
      )}
      {(deposit > 0 || feeOf(b).paidAt) && (
        <div className="w-full flex flex-col gap-1.5 p-4 rounded-xl bg-amaran-50 text-sm">
          {deposit > 0 && <>
            <span className="w-full font-semibold text-amaran">Deposit of {rm(deposit)} paid to {vendorName}</span>
            <span className="w-full text-body">{vendorName}'s policy: cancel more than 60 days before the event and they refund you {rm(Math.round(deposit / 2))} directly. Less than 60 days, no refund. They keep the rest for holding your date.</span>
            <span className="w-full font-semibold num">If cancelled today: {rm(refund)} back from {vendorName}</span>
          </>}
          {feeOf(b).paidAt && <span className="w-full text-body">The WEEV booking fee of {rm(feeOf(b).amount)} isn't refunded when you cancel.</span>}
        </div>
      )}
      <div role="radiogroup" aria-label="Cancellation reason" className="w-full flex flex-col gap-2">
        {REASONS.map(rs => (
          <label key={rs} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-xl border cursor-pointer', why === rs ? 'border-2 border-hijau bg-pucuk-50' : 'border-line bg-surface')}>
            <input type="radio" name="why" checked={why === rs} onChange={() => setWhy(rs)} className="w-5 h-5 shrink-0 accent-hijau" />
            <span className="flex-1 min-w-0 text-sm">{rs}</span>
          </label>
        ))}
      </div>
      {why === 'Other' && (
        <textarea value={more} onChange={e => setMore(e.target.value)} rows={3} aria-label="Other reason" placeholder="Tell us why"
          className="w-full px-3.5 py-3 bg-surface rounded-[10px] text-[15px] resize-none field" />
      )}
    </Sheet>
  );
}
