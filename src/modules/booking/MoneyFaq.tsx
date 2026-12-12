import { ChevronDown, ShieldCheck } from 'lucide-react';
import type { Booking } from '../../data/types';
import { fmtDate, rm } from '../../components/ui';
import { useT } from '../../prefs';
import { BOOKING_FEE_PCT, feeOf, refundToday } from './money';

/** plain answers to "where does my money go and what if it goes wrong" (user test: the cautious parent).
 *  Payment model option 1 (2026-12-11): only the booking fee goes through WEEV. */
export default function MoneyFaq({ b, vendorName }: { b: Booking; vendorName: string }) {
  const t = useT();
  const { deposit } = refundToday(b);
  const fee = feeOf(b);
  const qa: [string, string][] = [
    [t('What did I pay WEEV?'), t('The {fee} booking fee ({pct}% of the package). It locked {date} with {vendor}. That is the only money WEEV takes from you.', { fee: rm(fee.amount), pct: BOOKING_FEE_PCT, date: fmtDate(b.date), vendor: vendorName })],
    [t('Where do the deposit and the rest go?'), t('Straight to {vendor}. Pay only the registered business account shown on this booking, never one sent in chat. Then tap "I\'ve paid" so {vendor} confirms it and you both have a record.', { vendor: vendorName })],
    [t("What if the vendor doesn't show up?"), t('Tap "Report a problem" on this booking. Your booking fee is refunded in full and our team reviews the vendor within 24 hours. Your deposit is with {vendor}, so ask them for it back; your payment record and their confirmation back you up.', { vendor: vendorName })],
    [t('What if a payment is late?'), t("WEEV doesn't cancel your booking. Pay {vendor} as soon as you can; their own terms apply. We remind you on WhatsApp before each due date.", { vendor: vendorName })],
    [t('What if I cancel?'), deposit > 0
      ? t("{vendor} refunds {amount} of your deposit if you cancel more than 60 days before the event, and keeps the rest for holding your date. The booking fee isn't refunded.", { vendor: vendorName, amount: rm(Math.round(deposit / 2)) })
      : t("The booking fee isn't refunded when you cancel. You haven't paid the vendor anything yet.")],
  ];
  return (
    <section className="w-full flex flex-col gap-1 p-5 rounded-2xl bg-surface shadow-card">
      <h2 className="w-full flex flex-row items-center gap-2 pb-1 text-base font-semibold"><ShieldCheck className="w-5 h-5 shrink-0 text-hijau" />{t('How paying works')}</h2>
      {qa.map(([q, a]) => (
        <details key={q} className="w-full group border-t border-line first-of-type:border-t-0">
          <summary className="w-full min-h-11 flex flex-row items-center gap-2 py-2.5 text-[15px] font-semibold cursor-pointer list-none">
            <span className="flex-1 min-w-0">{q}</span><ChevronDown className="w-4 h-4 shrink-0 text-muted group-open:rotate-180" />
          </summary>
          <p className="w-full pb-3 text-[15px] leading-6 text-body">{a}</p>
        </details>
      ))}
    </section>
  );
}
