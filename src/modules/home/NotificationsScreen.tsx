import { AlertTriangle, CalendarClock, ChevronRight, Mail, Wallet } from 'lucide-react';
import { useStore } from '../../store';
import { nav } from '../../router';
import { EmptyState, Pill, TopBar, cx, fmtDate, rm } from '../../components/ui';
import { notices, type Notice } from './reminders';

const when = (d: number) => (d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`);

/** copy per reminder kind; deposits follow the 14/7/3/1-day reminder schedule */
function text(n: Notice): { title: string; body: string } {
  switch (n.kind) {
    case 'deposit': return { title: `Lock your date with ${n.vendor}`, body: `Pay the ${rm(n.amount ?? 0)} booking fee by ${fmtDate(n.date!)} to lock your date. Otherwise, the booking will lapse.` };
    case 'overdue': return { title: `${n.label} for ${n.vendor} is ${-n.days} days overdue`, body: `${rm(n.amount ?? 0)} was due on ${fmtDate(n.date!)}. Pay ${n.vendor} directly and mark it paid in WEEV.` };
    case 'instalment': return { title: `${n.label} for ${n.vendor} due ${when(n.days)}`, body: `${rm(n.amount ?? 0)} is due on ${fmtDate(n.date!)}. Pay ${n.vendor} directly and mark it paid in WEEV.` };
    case 'rsvpClose': return { title: `Wedding invite RSVP closes ${when(n.days)}`, body: `Guests can respond until ${fmtDate(n.date!)}. Share the invite again with those who haven't replied.` };
    case 'rsvpNew': return { title: `${n.count} new RSVP ${n.count === 1 ? 'response' : 'responses'}`, body: 'See who is attending and read their wishes.' };
  }
}

const ICON = { deposit: Wallet, overdue: AlertTriangle, instalment: CalendarClock, rsvpClose: Mail, rsvpNew: Mail };

export default function NotificationsScreen() {
  const { s } = useStore();
  // overdue first (matches the Home alert), then the existing order
  const list = notices(s.bookings, s.invitation, s.rsvps).sort((a, b) => Number(b.kind === 'overdue') - Number(a.kind === 'overdue'));
  return (
    <div className="w-full flex flex-col">
      <TopBar title="Notifications" fallback="/" />
      <div className="w-full flex flex-col gap-3 p-4">
        {list.length === 0 ? (
          <EmptyState pose="sleeping-nest" title="No reminders right now" body="We'll remind you 14, 7, 3 and 1 day before each payment." />
        ) : (
          <>
            <p className="w-full text-sm text-muted">Reminders are sent 14, 7, 3 and 1 day before each payment.</p>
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
                    {(red || n.urgent) && <Pill tone={red ? 'bahaya' : 'amaran'} className="!bg-surface">{red ? 'Overdue' : 'Due soon'}</Pill>}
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
