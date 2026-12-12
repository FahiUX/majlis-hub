import { AlertTriangle, CalendarClock, ChevronRight, Mail, Wallet } from 'lucide-react';
import { useStore } from '../../store';
import { useT } from '../../prefs';
import { nav } from '../../router';
import { Button, EmptyState, Pill, TopBar, cx, fmtDate, rm } from '../../components/ui';
import { notices, type Notice } from './reminders';

const ICON = { deposit: Wallet, overdue: AlertTriangle, instalment: CalendarClock, rsvpClose: Mail, rsvpNew: Mail };

export default function NotificationsScreen() {
  const { s } = useStore();
  const t = useT();
  const when = (d: number) => (d === 0 ? t('today') : d === 1 ? t('tomorrow') : t('in {days} days', { days: d }));
  const text = (n: Notice): { title: string; body: string } => {
    switch (n.kind) {
      case 'deposit':
        return {
          title: t('Lock your date with {vendor}', { vendor: n.vendor ?? '' }),
          body: t('Pay the {amount} booking fee by {date} to lock your date. Otherwise, the booking will lapse.', { amount: rm(n.amount ?? 0), date: fmtDate(n.date!) }),
        };
      case 'overdue':
        return {
          title: t('{label} for {vendor} is {days} days overdue', { label: t(n.label ?? ''), vendor: n.vendor ?? '', days: -n.days }),
          body: t('{amount} was due on {date}. Pay {vendor} directly and mark it paid in WEEV.', { amount: rm(n.amount ?? 0), date: fmtDate(n.date!), vendor: n.vendor ?? '' }),
        };
      case 'instalment':
        return {
          title: t('{label} for {vendor} due {when}', { label: t(n.label ?? ''), vendor: n.vendor ?? '', when: when(n.days) }),
          body: t('{amount} is due on {date}. Pay {vendor} directly and mark it paid in WEEV.', { amount: rm(n.amount ?? 0), date: fmtDate(n.date!), vendor: n.vendor ?? '' }),
        };
      case 'rsvpClose':
        return {
          title: t('Wedding invite RSVP closes {when}', { when: when(n.days) }),
          body: t("Guests can respond until {date}. Share the invite again with those who haven't replied.", { date: fmtDate(n.date!) }),
        };
      case 'rsvpNew':
        return {
          title: n.count === 1 ? t('1 new RSVP response') : t('{count} new RSVP responses', { count: n.count ?? 0 }),
          body: t('See who is attending and read their wishes.'),
        };
    }
  };

  if (!s.authed) {
    return (
      <div className="w-full flex flex-col">
        <TopBar title={t('Notifications')} fallback="/" />
        <EmptyState
          pose="sleeping-nest"
          title={t('Log in to see your reminders')}
          body={t("We'll remind you 14, 7, 3 and 1 day before each payment.")}
          action={<Button onClick={() => nav('/masuk?next=' + encodeURIComponent('/notifikasi'))}>{t('Log in')}</Button>}
        />
      </div>
    );
  }

  // overdue first (matches the Home alert), then the existing order
  const list = notices(s.bookings, s.invitation, s.rsvps).sort((a, b) => Number(b.kind === 'overdue') - Number(a.kind === 'overdue'));
  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Notifications')} fallback="/" />
      <div className="w-full flex flex-col gap-3 p-4">
        {list.length === 0 ? (
          <EmptyState pose="sleeping-nest" title={t('No reminders right now')} body={t("We'll remind you 14, 7, 3 and 1 day before each payment.")} />
        ) : (
          <>
            <p className="w-full text-sm text-muted">{t('Reminders are sent 14, 7, 3 and 1 day before each payment.')}</p>
            {list.map(n => {
              const Icon = ICON[n.kind];
              // one colour, one meaning: overdue = red (bahaya), due soon = amber (amaran)
              const red = n.kind === 'overdue';
              const { title, body } = text(n);
              return (
                <button key={n.id} onClick={() => nav(n.to)}
                  className={cx('w-full flex flex-row items-start gap-3 p-4 rounded-2xl text-left', red ? 'bg-bahaya-50 border border-bahaya/30' : n.urgent ? 'bg-amaran-50 border border-amaran/30' : 'bg-surface shadow-card')}>
                  <span className={cx('w-10 h-10 shrink-0 rounded-full flex items-center justify-center', red ? 'bg-surface text-bahaya' : n.urgent ? 'bg-surface text-amaran' : 'bg-sunk text-hijau')}><Icon className="w-5 h-5 shrink-0" /></span>
                  <span className="flex-1 min-w-0 flex flex-col gap-1">
                    {(red || n.urgent) && <Pill tone={red ? 'bahaya' : 'amaran'} className="!bg-surface">{red ? t('Overdue') : t('Due soon')}</Pill>}
                    <span className="w-full text-[15px] font-semibold">{title}</span>
                    <span className="w-full text-sm text-body">{body}</span>
                  </span>
                  <ChevronRight className="w-5 h-5 shrink-0 text-muted" />
                </button>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
