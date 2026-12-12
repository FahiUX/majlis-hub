import { useEffect, useState, type ReactNode } from 'react';
import { Award, CalendarDays, CalendarRange, Check, CircleAlert, CircleCheckBig, ClipboardList, Clapperboard, Clock, Copy, CreditCard, Hourglass, Inbox, LayoutDashboard, LogOut, Menu, MessageCircle, ShieldCheck, Sparkles, Star, Store, UserPlus } from 'lucide-react';
import type { Route } from '../../router';
import { nav } from '../../router';
import { useStore, addDays, TODAY } from '../../store';
import { usePrefs, useT } from '../../prefs';
import { vendorById } from '../../data/mock';
import { ME_VENDOR } from '../../data/wave2';
import type { ListingStatus } from '../../data/types';
import { BOOKING_FEE_PCT, effective } from '../booking/money';

import { Button, Chip, Divider, Pill, TopBar, cx, fmtDate } from '../../components/ui';
import { useRows } from './kit';
import { byUrgency, hoursLeft, replyLabel } from './logic';
import { BookingDetail, BookingList } from './Bookings';
import Calendar from './Calendar';
import { Payments, Profile } from './Listing';
import Reviews from './Reviews';
import { Upload, Videos } from './Videos';
import { Inbox as InboxScreen, Thread } from './Inbox';
import Onboarding from './Onboarding';

const TABS = [
  { to: '/v', key: undefined, label: 'Home', Icon: LayoutDashboard },
  { to: '/v/tempahan', key: 'tempahan', label: 'Bookings', Icon: ClipboardList },
  { to: '/v/kalendar', key: 'kalendar', label: 'Calendar', Icon: CalendarDays },
  { to: '/v/video', key: 'video', label: 'Videos', Icon: Clapperboard },
  { to: '/v/lagi', key: 'lagi', label: 'More', Icon: Menu },
];
const UNDER_LAGI = ['lagi', 'profil', 'bayaran', 'ulasan', 'mesej', 'langganan'];

function VendorNav({ tab }: { tab: string | undefined }) {
  const t = useT();
  const active = tab && UNDER_LAGI.includes(tab) ? 'lagi' : tab;
  return (
    <nav aria-label={t('Vendor navigation')} className="sticky bottom-0 z-20 w-full flex flex-row items-stretch shrink-0 bg-surface border-t border-line">
      {TABS.map(({ to, key, label, Icon }) => {
        const on = key === active;
        return (
          <button key={to} onClick={() => nav(to)} aria-current={on ? 'page' : undefined}
            className={cx('flex-1 min-w-0 min-h-11 flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold', on ? 'text-hijau' : 'text-muted')}>
            <Icon className="w-6 h-6 shrink-0" strokeWidth={on ? 2.25 : 1.75} />
            {t(label)}
          </button>
        );
      })}
    </nav>
  );
}

export default function VendorApp({ r }: { r: Route }) {
  const [, a, b] = r.parts;
  const full = (a === 'tempahan' && b) || a === 'daftar' || (a === 'mesej' && b) || (a === 'video' && b === 'baru');
  const screen = (() => {
    switch (a) {
      case 'tempahan': return b ? <BookingDetail id={b} action={r.q.get('aksi')} /> : <BookingList />;
      case 'kalendar': return <Calendar />;
      case 'video': return b === 'baru' ? <Upload /> : <Videos />;
      case 'lagi': return <More />;
      case 'profil': return <Profile />;
      case 'bayaran': return <Payments />;
      case 'langganan': return <SubscriptionScreen />;
      case 'ulasan': return <Reviews />;
      case 'mesej': return b ? <Thread id={b} /> : <InboxScreen />;
      case 'daftar': return <Onboarding />;
      default: return <Dashboard />;
    }
  })();
  return (
    <div className="w-full flex-1 flex flex-col">
      <div className="w-full flex-1 flex flex-col">{screen}</div>
      {!full && <VendorNav tab={a} />}
    </div>
  );
}

/* ---------- Lagi menu ---------- */
function MenuRow({ icon, label, sub, to, onClick }: { icon: ReactNode; label: string; sub?: string; to?: string; onClick?: () => void }) {
  return (
    <button onClick={onClick ?? (() => nav(to!))} className="w-full flex flex-row items-center gap-3 min-h-11 text-left">
      <span className="w-10 h-10 shrink-0 rounded-full bg-sunk text-hijau flex items-center justify-center">{icon}</span>
      <span className="flex-1 min-w-0 flex flex-col">
        <span className="w-full text-[15px] font-semibold">{label}</span>
        {sub && <span className="w-full text-xs text-muted">{sub}</span>}
      </span>
    </button>
  );
}

const STATUS_LABEL: Record<ListingStatus, string> = { draft: 'Draft', submitted: 'In review', verified: 'Verified', rejected: 'Rejected' };

function More() {
  const { s, set, toast } = useStore();
  const { demo, t } = usePrefs();
  const rows: [ReactNode, string, string, string][] = [
    [<Award className="w-5 h-5 shrink-0" />, 'WEEV Verified Pro', s.subscription.tier === 'pro' ? t('Active · Featured & promo ad slots unlocked') : t('Upgrade · Official badge & Featured placement'), '/v/langganan'],
    [<Store className="w-5 h-5 shrink-0" />, t('Profile & Packages'), t('Gallery, about us, packages'), '/v/profil'],
    [<CreditCard className="w-5 h-5 shrink-0" />, t('Payments'), t('Deposit, instalments, cancellation policy'), '/v/bayaran'],
    [<Star className="w-5 h-5 shrink-0" />, t('Reviews'), t('Reply to and report reviews'), '/v/ulasan'],
    [<MessageCircle className="w-5 h-5 shrink-0" />, t('Messages'), t('Conversations with customers'), '/v/mesej'],
    ...(demo ? [[<UserPlus className="w-5 h-5 shrink-0" />, t('Register new vendor'), t('4-step onboarding demo'), '/v/daftar'] as [ReactNode, string, string, string]] : []),
  ];
  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('More')} fallback="/v" />
      <div className="w-full flex flex-col gap-4 p-5">
        <div className="w-full flex flex-col gap-4 p-4 rounded-2xl bg-surface shadow-card">
          {rows.map(([icon, label, sub, to], i) => (
            <div key={to} className="w-full flex flex-col gap-4">
              {i > 0 && <Divider />}
              <MenuRow icon={icon} label={label} sub={sub} to={to} />
            </div>
          ))}
        </div>
        {demo && (
          <div className="w-full flex flex-col gap-3 p-4 rounded-2xl border border-dashed border-line2">
            <span className="w-full text-xs font-semibold text-muted">{t('Demo: listing status')}</span>
            <div className="w-full flex flex-row flex-wrap gap-2">
              {(Object.keys(STATUS_LABEL) as ListingStatus[]).map(st => (
                <Chip key={st} on={s.listing.status === st} onClick={() => {
                  set(p => ({ listing: { ...p.listing, status: st, rejectReason: st === 'rejected' ? 'SSM number does not match company name' : undefined } }));
                  toast(t('Listing status: {status}', { status: t(STATUS_LABEL[st]) }));
                }}>{t(STATUS_LABEL[st])}</Chip>
              ))}
            </div>
          </div>
        )}
        <div className="w-full flex flex-col gap-4 p-4 rounded-2xl bg-surface shadow-card">
          <MenuRow icon={<LogOut className="w-5 h-5 shrink-0" />} label={t('Back to customer app')} to="/akaun" />
        </div>
      </div>
    </div>
  );
}

/* ---------- V-2.0 Dashboard ---------- */
function Banner() {
  const { s } = useStore();
  const t = useT();
  const L = s.listing;
  const box = 'w-full flex flex-row items-start gap-3 p-4 rounded-2xl';
  return (
    <div className="w-full flex flex-col gap-3">
      {L.status === 'verified' && (
        <div className={cx(box, 'bg-sunk')}><CircleCheckBig className="w-5 h-5 shrink-0 text-hijau" />
          <span className="flex-1 min-w-0 flex flex-col gap-0.5"><span className="w-full text-sm font-semibold">{t('Listing verified')}</span><span className="w-full text-sm text-body">{t('Your profile appears in customer search.')}</span></span></div>
      )}
      {L.status === 'submitted' && (
        <div className={cx(box, 'bg-amaran-50')}><Hourglass className="w-5 h-5 shrink-0 text-amaran" />
          <span className="flex-1 min-w-0 flex flex-col gap-0.5"><span className="w-full text-sm font-semibold text-amaran">{t('In review')}</span><span className="w-full text-sm text-body">{t("We'll verify within 2 working days.")}</span></span></div>
      )}
      {L.status === 'rejected' && (
        <div role="alert" className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-bahaya-50">
          <span className="w-full flex flex-row items-center gap-2 text-sm font-semibold text-bahaya"><CircleAlert className="w-5 h-5 shrink-0" />{t('Application rejected')}</span>
          <span className="w-full text-sm text-body">{t('Reason: {reason}', { reason: L.rejectReason ? t(L.rejectReason) : t('not specified') })}</span>
          <Button variant="danger" onClick={() => nav('/v/daftar')}>{t('Fix & resubmit')}</Button>
        </div>
      )}
      {L.status === 'draft' && (
        <div className={cx(box, 'bg-sunk')}><Clock className="w-5 h-5 shrink-0 text-muted" />
          <span className="flex-1 min-w-0 flex flex-col gap-0.5"><span className="w-full text-sm font-semibold">{t('Listing not submitted')}</span><span className="w-full text-sm text-body">{t('Complete the checklist below to start receiving bookings.')}</span></span></div>
      )}
      {L.pendingReverify && (
        <div className={cx(box, 'bg-amaran-50')}><Hourglass className="w-5 h-5 shrink-0 text-amaran" />
          <span className="flex-1 min-w-0 flex flex-col gap-0.5"><span className="w-full text-sm font-semibold text-amaran">{t('Changes pending re-verification')}</span><span className="w-full text-sm text-body">{t('{detail}. Your existing listing stays live during review.', { detail: L.pendingReverify })}</span></span></div>
      )}
    </div>
  );
}

function Checklist() {
  const { s } = useStore();
  const t = useT();
  const items: [string, boolean, string][] = [
    [t('Complete profile & gallery'), !!s.listing.about, '/v/profil'],
    [t('Add at least 1 package'), s.listing.packages.length > 0, '/v/profil'],
    [t('Submit documents for verification'), s.listing.status !== 'draft', '/v/daftar'],
    [t('Set calendar & capacity'), s.listing.blocked.length > 0, '/v/kalendar'],
    [t('Upload your first video'), s.videos.length > 0, '/v/video'],
  ];
  return (
    <div className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-surface shadow-card">
      <h2 className="w-full text-base font-semibold">{t('New vendor checklist')}</h2>
      {items.map(([label, done, to]) => (
        <button key={label} onClick={() => nav(to)} className="w-full flex flex-row items-center gap-3 min-h-11 text-left">
          <span className={cx('w-6 h-6 shrink-0 rounded-full flex items-center justify-center', done ? 'bg-hijau text-white' : 'border-[1.5px] border-line2 bg-surface')}>{done && <CircleCheckBig className="w-4 h-4 shrink-0" />}</span>
          <span className={cx('flex-1 min-w-0 text-sm', done ? 'text-muted line-through' : 'font-medium')}>{label}</span>
          <span className="w-fit text-xs font-semibold text-muted">{done ? t('Done') : t('Pending')}</span>
        </button>
      ))}
    </div>
  );
}

function Dashboard() {
  const { s } = useStore();
  const t = useT();
  const rows = useRows();
  const v = vendorById(ME_VENDOR)!;
  const [loading, setLoading] = useState(true);
  useEffect(() => { const timer = window.setTimeout(() => setLoading(false), 350); return () => window.clearTimeout(timer); }, []);

  const st = rows.map(b => [b, effective(b)] as const);
  const newReq = st.filter(([, x]) => x === 'requested').length;
  const upcoming = st.filter(([b, x]) => ['accepted', 'deposit_due', 'confirmed'].includes(x) && b.date >= TODAY && b.date <= addDays(TODAY, 30)).length;
  const asked = st.filter(([, x]) => x !== 'cancelled');
  const answered = asked.filter(([, x]) => !['requested', 'expired'].includes(x)).length;
  const rate = asked.length ? Math.round((answered / asked.length) * 100) : 0;
  const { rating, reviews } = v;
  const urgent = byUrgency(rows).filter(b => effective(b) === 'requested' || (effective(b) === 'deposit_due' && (b.depositDeadline ?? b.date) <= addDays(TODAY, 7))).slice(0, 5);
  const kpis: [string, string, ReactNode][] = [
    [t('New requests'), String(newReq), <Inbox className="w-5 h-5 shrink-0" />],
    [t('30-day events'), String(upcoming), <CalendarRange className="w-5 h-5 shrink-0" />],
    [t('Reply rate'), `${rate}%`, <MessageCircle className="w-5 h-5 shrink-0" />],
    [t('Rating'), reviews ? `${rating.toFixed(1)} (${reviews})` : t('None'), <Star className="w-5 h-5 shrink-0" />],
  ];

  return (
    <div className="w-full flex flex-col">
      <TopBar title={v.name} fallback="/akaun" />
      <div className="w-full flex flex-col gap-6 p-5">
        <Banner />
        {loading ? (
          <div aria-busy="true" aria-label={t('Loading')} className="w-full flex flex-col gap-3">
            {[0, 1].map(i => <div key={i} className="w-full flex flex-row gap-3">{[0, 1].map(j => <div key={j} className="flex-1 min-w-0 h-[92px] rounded-2xl bg-skeleton animate-pulse" />)}</div>)}
            <div className="w-full h-[120px] rounded-2xl bg-skeleton animate-pulse" />
          </div>
        ) : (
          <>
            <div className="w-full flex flex-col gap-3">
              {[kpis.slice(0, 2), kpis.slice(2)].map((pair, i) => (
                <div key={i} className="w-full flex flex-row items-stretch gap-3">
                  {pair.map(([label, val, icon]) => (
                    <div key={label} className="flex-1 min-w-0 flex flex-col gap-2 p-4 rounded-2xl bg-surface shadow-card">
                      <span className="w-full flex flex-row items-center gap-2 text-hijau">{icon}<span className="flex-1 min-w-0 text-xs font-semibold text-muted">{label}</span></span>
                      <span className="w-full text-2xl font-bold num">{val}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {rows.length === 0 ? <Checklist /> : (
              <section className="w-full flex flex-col gap-3">
                <h2 className="w-full text-base font-semibold">{t('Needs attention · {count}', { count: urgent.length })}</h2>
                {urgent.length === 0 && <p className="w-full text-sm text-muted">{t('No urgent actions. Great job!')}</p>}
                {urgent.map(b => {
                  const req = effective(b) === 'requested';
                  const h = hoursLeft(b);
                  return (
                    <button key={b.id} onClick={() => nav(`/v/tempahan/${b.id}`)} className="w-full flex flex-col gap-2 p-4 rounded-2xl bg-surface shadow-card text-left">
                      <span className="w-full flex flex-row items-center gap-2">
                        <span className="flex-1 min-w-0 text-[15px] font-semibold">{b.customer}</span>
                        <Pill tone={req ? (h < 6 ? 'bahaya' : 'muted') : 'amaran'}>{req ? t('Reply needed') : t('Fee due')}</Pill>
                      </span>
                      <span className="w-full text-sm text-muted">{fmtDate(b.date)} · {b.place}</span>
                      <span className={cx('w-full flex flex-row items-center gap-1.5 text-sm font-semibold', req && h < 6 ? 'text-bahaya' : 'text-amaran')}>
                        <Hourglass className="w-4 h-4 shrink-0" />
                        <span className="flex-1 min-w-0">{req ? t('Reply within {time}', { time: replyLabel(h) }) : t('Booking fee due {date}', { date: fmtDate(b.depositDeadline ?? b.date) })}</span>
                      </span>
                    </button>
                  );
                })}
                <Button variant="secondary" onClick={() => nav('/v/tempahan')}>{t('All bookings')}</Button>
              </section>
            )}
            {s.listing.status === 'draft' && rows.length > 0 && <Checklist />}
          </>
        )}
      </div>
    </div>
  );
}


/* ---------- WEEV Verified Pro Subscription & Referral (17 Nov + 25 Nov team spec) ---------- */
function SubscriptionScreen() {
  const { s, set, toast } = useStore();
  const { demo, t } = usePrefs();
  const isPro = s.subscription.tier === 'pro';

  const toggleSub = () => {
    const nextTier = isPro ? 'free' : 'pro';
    set(p => ({
      subscription: { ...p.subscription, tier: nextTier, activeSince: nextTier === 'pro' ? TODAY : undefined },
      featured: nextTier === 'pro'
        ? (p.featured.includes(ME_VENDOR) ? p.featured : [...p.featured, ME_VENDOR])
        : p.featured.filter(id => id !== ME_VENDOR),
    }));
    toast(nextTier === 'pro' ? t('WEEV Verified Pro activated! Your profile is now Featured.') : t('Switched to Basic (Free) plan.'));
  };

  const copyRef = () => {
    navigator.clipboard?.writeText(s.subscription.referralCode);
    toast(t('Referral code {code} copied', { code: s.subscription.referralCode }));
  };

  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('WEEV Verified Subscription')} fallback="/v/lagi" />
      <div className="w-full flex flex-col gap-4 p-5">
        <div className="w-full flex flex-col gap-3 p-5 rounded-3xl bg-hijau text-white">
          <div className="w-full flex flex-row items-center justify-between gap-2">
            <span className="flex flex-row items-center gap-2 text-xs font-bold uppercase tracking-wider text-emas">
              <Sparkles className="w-4 h-4 shrink-0" />{isPro ? t('Active plan') : t('Recommended plan')}
            </span>
            <Pill tone={isPro ? 'hijau' : 'white'}>{isPro ? 'WEEV Verified Pro' : t('Basic · Free')}</Pill>
          </div>
          <div className="w-full flex flex-col gap-1">
            <h1 className="w-full text-2xl font-extrabold">WEEV Verified Pro</h1>
            <p className="w-full text-sm text-white/80">
              {isPro ? t('Active since {date}. Your profile is highlighted in the Featured row.', { date: fmtDate(s.subscription.activeSince ?? TODAY) }) : t('Build trust with couples and unlock weekly promotional ad slots.')}
            </p>
          </div>
          <div className="w-full flex flex-row items-baseline gap-1 pt-1">
            <span className="text-3xl font-extrabold num">RM 49</span>
            <span className="text-xs text-white/75">{t('/ month · cancel anytime')}</span>
          </div>
        </div>

        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <h2 className="w-full text-base font-semibold">{t('WEEV Verified Pro benefits')}</h2>
          {[
            [t('WEEV Verified badge'), t('Key trust mark on your vendor card and public profile.')],
            [t('Featured in search'), t('Top priority when couples browse your category.')],
            [t('Promo wall on Home'), t('Upload seasonal discount posters or flyers straight to Home.')],
            [t('Customers pay you directly'), t('WEEV takes a {pct}% booking fee from the customer to lock the date. No commission on your package.', { pct: BOOKING_FEE_PCT })],
          ].map(([title, sub]) => (
            <div key={title} className="w-full flex flex-row items-start gap-3">
              <span className="w-7 h-7 shrink-0 rounded-full bg-sunk text-hijau flex items-center justify-center mt-0.5"><Check className="w-4 h-4 shrink-0" /></span>
              <span className="flex-1 min-w-0 flex flex-col">
                <span className="w-full text-sm font-semibold">{title}</span>
                <span className="w-full text-xs text-muted">{sub}</span>
              </span>
            </div>
          ))}
          <Button block variant={isPro ? 'secondary' : 'primary'} onClick={toggleSub}>
            <ShieldCheck className="w-4 h-4 shrink-0" />{isPro ? t('Switch to Basic (Free)') : demo ? t('Activate WEEV Verified Pro (Demo)') : t('Activate WEEV Verified Pro')}
          </Button>
        </div>

        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <span className="w-full text-sm font-bold text-hijau">{t('Early Vendor Referral Code')}</span>
          <p className="w-full text-xs text-body">
            {t('Share this code with fellow vendors. They get their onboarding fee waived, and you earn WEEV promo credit.')}
          </p>
          <div className="w-full flex flex-row items-center gap-2 p-3 rounded-xl bg-surface border border-line2">
            <span className="flex-1 min-w-0 font-mono text-sm font-bold tracking-wider">{s.subscription.referralCode}</span>
            <Button variant="secondary" onClick={copyRef}><Copy className="w-4 h-4 shrink-0" />{t('Copy')}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
