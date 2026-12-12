import { ChevronRight, Hourglass } from 'lucide-react';
import { useStore, daysBetween, TODAY } from '../../store';
import { nav } from '../../router';
import { vendorById } from '../../data/mock';
import type { Booking } from '../../data/types';
import { effective } from './money';
import MoneyBar from './MoneyBar';
import { useT } from '../../prefs';
import { Button, EmptyState, Img, StatusChip, TopBar, cx, fmtDate, rm } from '../../components/ui';

export { effective } from './money';

export function DepositLine({ b }: { b: Booking }) {
  const t = useT();
  const left = daysBetween(TODAY, b.depositDeadline ?? TODAY);
  return (
    <span className={cx('w-full flex flex-row items-center gap-1.5 text-sm font-semibold', left <= 3 ? 'text-bahaya' : 'text-amaran')}>
      <Hourglass className="w-4 h-4 shrink-0" />
      <span className="flex-1 min-w-0">{left <= 0 ? t('Last day to lock your date') : t(left === 1 ? '{n} day left to pay the booking fee' : '{n} days left to pay the booking fee', { n: left })}</span>
    </span>
  );
}

const GROUPS: [string, (b: Booking) => boolean][] = [
  ['Action needed', b => effective(b) === 'deposit_due'],
  ['Active', b => ['requested', 'accepted', 'confirmed'].includes(effective(b))],
  ['Past', b => !['deposit_due', 'requested', 'accepted', 'confirmed'].includes(effective(b))],
];

export default function BookingList() {
  const { s } = useStore();
  const t = useT();
  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('My bookings')} fallback="/majlis" />
      {s.bookings.length === 0 ? (
        <EmptyState pose="sleeping-nest" title={t('No bookings yet')} body={t('Browse vendors and send a request. All your bookings will appear here.')} action={<Button onClick={() => nav('/cari')}>{t('Browse vendors')}</Button>} />
      ) : (
        <div className="w-full flex flex-col gap-6 p-5">
          <MoneyBar bookings={s.bookings} budget={s.event?.budget} />
          {GROUPS.map(([label, fn]) => {
            const list = s.bookings.filter(fn);
            if (!list.length) return null;
            return (
              <section key={label} className="w-full flex flex-col gap-3">
                <h2 className="w-full text-base font-semibold">{t(label)} · {list.length}</h2>
                {list.map(b => {
                  const v = vendorById(b.vendorId);
                  if (!v) return null;
                  const pkg = v.packages.find(p => p.id === b.packageId);
                  return (
                    <button key={b.id} onClick={() => nav(`/tempahan/${b.id}`)} className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-surface shadow-card text-left">
                      <div className="w-full flex flex-row items-center gap-3">
                        <Img src={v.img} cat={v.cat} alt="" className="w-14 h-14 shrink-0 rounded-xl" />
                        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                          <span className="w-full text-[15px] font-semibold">{v.name}</span>
                          <span className="w-full text-sm text-muted">{pkg?.name} · {fmtDate(b.date)}</span>
                          <span className="w-full text-sm font-semibold num">{rm(b.total)}</span>
                        </div>
                        <ChevronRight className="w-5 h-5 shrink-0 text-muted" />
                      </div>
                      <StatusChip s={effective(b)} />
                      {effective(b) === 'deposit_due' && <DepositLine b={b} />}
                    </button>
                  );
                })}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
