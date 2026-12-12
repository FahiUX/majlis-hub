import { TODAY, addDays, daysBetween } from '../../store';
import type { Booking, BookingFee, TabungEntry } from '../../data/types';

/**
 * One source for booking status-by-date and money, so Planner, Tabung, booking list/detail
 * and vendor calendar always show the same numbers (PM audit consistency #3, #9).
 */

/** WEEV booking fee, option 1 (2026-12-11): a % of the package total, the only money paid through WEEV.
 *  Change the rate here only. */
export const BOOKING_FEE_PCT = 2;
export const bookingFee = (total: number) => Math.max(1, Math.round((total * BOOKING_FEE_PCT) / 100));
/** date is locked once the booking fee is paid */
export const LOCKED: Booking['status'][] = ['confirmed', 'completed', 'reviewed'];
/** the booking's fee; older saved data has none, so derive it (locked bookings count as paid) */
export const feeOf = (b: Booking): BookingFee =>
  b.fee ?? { amount: bookingFee(b.total), paidAt: LOCKED.includes(b.status) ? (b.payments[0]?.paidAt ?? b.createdAt) : undefined };

/** the vendor's registered business account (verified with their SSM/IC at onboarding). Customers pay ONLY this.
 *  Demo data: derived per vendor so customer app, vendor app and admin always show the same account. */
const BANKS = ['Maybank', 'CIMB Bank', 'Public Bank', 'Bank Islam', 'RHB Bank', 'Hong Leong Bank'];
export const payAccountOf = (v: { id: number; name: string }) => {
  const n = String(5000_0000_0000 + v.id * 7_919_331).slice(-12);
  return { bank: BANKS[v.id % BANKS.length], holder: v.name, number: `${n.slice(0, 4)} ${n.slice(4, 8)} ${n.slice(8)}`, last4: n.slice(-4) };
};

/** time-based states: unpaid deposit past its 30-day deadline = lapsed; no vendor reply within 48h = expired */
export const effective = (b: Booking): Booking['status'] =>
  b.status === 'deposit_due' && b.depositDeadline && b.depositDeadline < TODAY ? 'lapsed'
    : b.status === 'requested' && addDays(b.createdAt, 2) < TODAY ? 'expired'
      : b.status;

/** not booked: never counts toward spend, checklist or Tabung */
export const DEAD: Booking['status'][] = ['declined', 'expired', 'lapsed', 'cancelled'];
/** vendor said yes: the money is committed even before the deposit is paid */
export const COMMITTED: Booking['status'][] = ['deposit_due', 'confirmed', 'completed', 'reviewed'];
/** still holding a slot in a category (used for the "already have a vendor" warning) */
export const OPEN: Booking['status'][] = ['requested', 'accepted', 'deposit_due', 'confirmed'];

const paidOf = (b: Booking) => b.payments.reduce((t, p) => t + (p.paidAt ? p.amount : 0), 0);

/** committed = accepted-and-on totals; paid = payments made; pending = requests waiting for a vendor reply */
export function money(bookings: Booking[]) {
  let committed = 0, paid = 0, pending = 0;
  for (const b of bookings) {
    const st = effective(b);
    if (COMMITTED.includes(st)) { committed += b.total; paid += paidOf(b); }
    else if (st === 'requested' || st === 'accepted') pending += b.total;
  }
  return { committed, paid, pending, unpaid: committed - paid };
}

/** Tabung is a tracker: what was put aside, minus instalments paid since saving started */
export function tabungBalance(tabung: TabungEntry[], bookings: Booking[]) {
  const total = tabung.reduce((t, e) => t + e.amount, 0);
  const start = tabung.reduce((m, e) => (e.at < m ? e.at : m), '9999');
  const spent = bookings.flatMap(b => b.payments).reduce((t, p) => t + (p.paidAt && p.paidAt >= start ? p.amount : 0), 0);
  return { total, spent, balance: Math.max(0, total - spent) };
}

/** reminder schedule before a due date (C-4.4): 14/7/3/1 days before; "sent" once that day has passed */
export const reminders = (due: string) =>
  [14, 7, 3, 1].map(d => ({ days: d, at: addDays(due, -d), sent: addDays(due, -d) <= TODAY }));

/** deposit refund if cancelled today. The deposit sits with the vendor, so the VENDOR refunds it under their policy
 *  (half back when more than 60 days out). The WEEV booking fee is not refunded when the customer cancels. */
export const refundToday = (b: Booking) => {
  const dep = b.payments[0]?.paidAt ? b.payments[0].amount : 0;
  return { deposit: dep, refund: daysBetween(TODAY, b.date) > 60 ? Math.round(dep / 2) : 0 };
};

// self-check: npx tsx src/modules/booking/money.ts
if (typeof process !== 'undefined' && process.argv[1]?.endsWith('money.ts')) {
  const base: Booking = { id: 'a', vendorId: 7, packageId: '7-0', date: '2027-02-14', total: 1000, note: '', status: 'confirmed', createdAt: TODAY,
    payments: [{ label: 'D', amount: 300, due: TODAY, paidAt: '2026-11-01' }, { label: 'B', amount: 700, due: '2027-02-07' }] };
  const req: Booking = { ...base, id: 'r', status: 'requested', total: 500, payments: [] };
  const lapsed: Booking = { ...base, id: 'l', status: 'deposit_due', depositDeadline: '2026-11-01', payments: [] };
  const m = money([base, req, lapsed]);
  console.assert(m.committed === 1000 && m.paid === 300 && m.pending === 500 && m.unpaid === 700, `money ${JSON.stringify(m)}`);
  const t = tabungBalance([{ id: '1', amount: 800, note: '', at: '2026-10-28' }], [base]);
  console.assert(t.total === 800 && t.spent === 300 && t.balance === 500, `tabung ${JSON.stringify(t)}`);
  const before = tabungBalance([{ id: '1', amount: 800, note: '', at: '2026-11-05' }], [base]);
  console.assert(before.spent === 0, 'payment before saving started does not touch the tabung');
  const rem = reminders('2026-11-13');
  console.assert(rem.map(x => x.sent).join() === 'true,true,true,false', `reminders ${JSON.stringify(rem)}`);
  console.assert(refundToday(base).refund === 150 && refundToday({ ...base, date: '2026-12-01' }).refund === 0, 'refund');
  console.assert(bookingFee(4800) === 96 && feeOf(base).paidAt === '2026-11-01' && !feeOf(lapsed).paidAt, 'fee');
  console.log('money ok');
}
