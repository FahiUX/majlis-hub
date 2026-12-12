import { AlertTriangle, Bell, ChevronRight, LogIn, Megaphone, Play, Search, ShieldCheck, Star, Tag, CalendarPlus, RotateCcw, WifiOff } from 'lucide-react';
import { useStore, TODAY, daysBetween } from '../../store';
import { usePrefs, useT } from '../../prefs';
import { nav, swap, useRoute } from '../../router';
import { Button, Countdown, PRESS, PageTitle, WeaveRibbon, cx, fmtDate, plural } from '../../components/ui';
import { CATS, REELS, VENDORS, kmFrom, vendorById } from '../../data/mock';
import { notices } from './reminders';
import { BOOKING_FEE_PCT } from '../booking/money';
import { MiniVendorCard } from '../search/VendorCard';
import { WeevLogo } from '../../components/WeevLogo';
import { TempaPose, type TempaPoseName } from '../../components/TempaPose';

const EVENT_TYPES: { id: string; label: string; sub: string; pose: TempaPoseName; to: string }[] = [
  { id: 'wedding', label: 'Wedding', sub: 'Nikah & reception', pose: 'envelope', to: '/majlis/baru' },
  { id: 'aqiqah', label: 'Aqiqah', sub: 'Feast & kenduri', pose: 'thumbs-up', to: '/majlis/baru' },
  { id: 'birthday', label: 'Birthday', sub: 'Parties & milestones', pose: 'party-popper', to: '/majlis/baru' },
  { id: 'corporate', label: 'Corporate', sub: 'Dinners & launches', pose: 'checklist', to: '/majlis/baru' },
];

function SectionHead({ title, link, to }: { title: string; link?: string; to?: string }) {
  return (
    <div className="w-full flex flex-row items-center gap-2">
      <h2 className="flex-1 min-w-0 font-display text-xl leading-[26px] font-bold tracking-[-0.01em] text-ink">{title}</h2>
      {link && to && (
        <button
          onClick={() => nav(to)}
          className={cx('w-fit min-h-11 shrink-0 inline-flex items-center gap-0.5 px-2.5 -mr-2.5 rounded-full text-sm font-semibold text-hijau hover:bg-sunk', PRESS)}
        >
          {link}
          <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      )}
    </div>
  );
}

function Hero() {
  const { s } = useStore();
  const { lang, t } = usePrefs();
  const ev = s.event;
  const confirmed = s.bookings.filter(b => ['confirmed', 'completed', 'reviewed'].includes(b.status)).length;
  const total = ev?.cats.length ?? 0;
  const urgent = s.authed ? notices(s.bookings, s.invitation, s.rsvps).filter(n => n.urgent).length : 0;
  return (
    <section className="relative w-full flex flex-col overflow-hidden rounded-b-[24px] text-white"
      style={{ background: 'radial-gradient(110% 90% at 85% 10%, rgba(232, 181, 54, 0.24) 0%, transparent 60%), linear-gradient(170deg, color-mix(in oklab, var(--color-hijau), white 7%) 0%, var(--color-hijau) 100%)' }}>
      <div className="relative w-full flex flex-col gap-5 px-4 pt-5 pb-6">
        <div className="w-full flex flex-row items-center gap-2">
          <span className="flex-1 min-w-0 flex flex-row items-center gap-2 text-base font-bold">
            <WeevLogo light size={30} variant="full" />
          </span>
          {s.authed
            ? <span className="w-fit shrink-0 flex flex-row items-center gap-2">
                <button aria-label={urgent ? t('Notifications, {count} urgent', { count: urgent }) : t('Notifications')} onClick={() => nav('/notifikasi')} className="relative w-11 h-11 shrink-0 rounded-full bg-white/[.12] text-white flex items-center justify-center">
                  <Bell className="w-5 h-5 shrink-0" />
                  {urgent > 0 && <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-bahaya text-white text-[11px] font-bold flex items-center justify-center num">{urgent}</span>}
                </button>
                <button aria-label={t('Account')} onClick={() => nav('/akaun')} className="w-11 h-11 shrink-0 rounded-full bg-white/[.12] text-white font-display text-lg font-extrabold flex items-center justify-center">{s.userName.charAt(0)}</button>
              </span>
            : <button onClick={() => nav('/masuk?next=' + encodeURIComponent('/'))} className="w-fit min-h-11 shrink-0 inline-flex flex-row items-center gap-1.5 px-4 leading-5 rounded-full bg-surface text-hijau text-sm font-semibold whitespace-nowrap"><LogIn className="w-4 h-4 shrink-0" />{t('Log in')}</button>}
        </div>
        <div className="w-full flex flex-col gap-1">
          <p className="w-full text-sm text-pucuk-200">{s.authed ? t('Hi, {name}', { name: s.userName }) : t('Welcome to WEEV')}</p>
          <PageTitle onDark>{t('What do you need for your event?')}</PageTitle>
        </div>
        <button
          onClick={() => nav('/cari?focus=1')}
          className={cx('w-full min-h-12 flex flex-row items-center gap-2.5 px-4 py-3 rounded-full bg-surface text-ink shadow-float text-left', PRESS)}
        >
          <Search className="w-5 h-5 shrink-0 text-muted" />
          <span className="flex-1 min-w-0 truncate text-[15px] text-muted">{t('Search photographers, MCs, pelamin')}</span>
        </button>
        {!s.authed ? (
          <div className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-white/[.06]">
            <p className="w-full text-base font-semibold">{t('Plan your event in one place')}</p>
            <p className="w-full text-sm text-pucuk-200">{t('Log in to save vendors, send bookings and manage your budget.')}</p>
            <Button className="!bg-surface !text-hijau" onClick={() => nav('/masuk?next=' + encodeURIComponent('/'))}><LogIn className="w-4 h-4 shrink-0" />{t('Log in')}</Button>
          </div>
        ) : ev ? (
          <button onClick={() => nav('/majlis')} className={cx('w-full flex flex-row items-center gap-3.5 p-4 rounded-2xl bg-white/[.08] border border-white/12 text-left hover:bg-white/[.12]', PRESS)} aria-label={t('{name}, {days} left', { name: ev.name, days: plural(Math.max(0, daysBetween(TODAY, ev.date)), 'day') })}>
            <Countdown days={Math.max(0, daysBetween(TODAY, ev.date))} pct={total ? (confirmed / total) * 100 : 0} onDark />
            <span className="flex-1 min-w-0 flex flex-col gap-0.5">
              <span className="w-full font-display text-lg leading-6 font-extrabold">{ev.name}</span>
              <span className="w-full text-[13px] text-pucuk-200">{new Date(ev.date + 'T00:00:00').toLocaleDateString(lang === 'ms' ? 'ms-MY' : 'en-MY', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · {t('{count} guests', { count: ev.pax })}</span>
              <span className="w-full text-[13px] text-pucuk-200">{t('{confirmed}/{total} vendors confirmed', { confirmed, total })}</span>
              {total > 0 && <span className="w-full mt-1.5 block"><WeaveRibbon onDark done={confirmed} total={total} /></span>}
            </span>
            <ChevronRight className="w-5 h-5 shrink-0 text-white/80" />
          </button>
        ) : (
          <button onClick={() => nav('/majlis/baru')} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-2xl bg-white/[.08] border border-white/12 text-left hover:bg-white/[.12]', PRESS)}>
            <CalendarPlus className="w-6 h-6 shrink-0 text-pucuk-200" />
            <span className="flex-1 min-w-0 text-base font-semibold">{t('Start planning your event')}</span>
            <ChevronRight className="w-5 h-5 shrink-0 text-white/80" />
          </button>
        )}
      </div>
    </section>
  );
}

const TRUST = [
  { Icon: ShieldCheck, t: 'Verified vendors carry a badge', d: 'We check SSM (business) or IC (freelancer) before they can take bookings.' },
  { Icon: Star, t: 'Real reviews only', d: 'Only customers who completed a booking through WEEV can leave a review.' },
  { Icon: Tag, t: 'Clear pricing, locked dates', d: 'Prices in RM. A {pct}% booking fee locks your date; you pay the vendor directly.' },
];

/** Loading state (?demo=loading): shimmer blocks in the shape of the sections */
function HomeSkeleton() {
  const t = useT();
  return (
    <div className="w-full flex flex-col gap-8 p-4" aria-busy="true" aria-label={t('Loading')}>
      <div className="w-full flex flex-col gap-3">
        <div className="w-32 h-6 rounded-full skeleton" />
        <div className="w-full grid grid-cols-4 gap-2">{Array.from({ length: 8 }, (_, i) => <div key={i} className="w-full h-[92px] rounded-2xl skeleton" />)}</div>
      </div>
      <div className="w-full flex flex-row gap-3">{Array.from({ length: 3 }, (_, i) => <div key={i} className="w-[132px] h-[200px] shrink-0 rounded-xl skeleton" />)}</div>
    </div>
  );
}

/** Error state (?demo=error): sections could not load, retry */
function HomeError() {
  const t = useT();
  return (
    <div className="w-full flex flex-col p-4">
      <div role="alert" className="w-full flex flex-col items-center gap-3 p-6 rounded-2xl bg-bahaya-50 text-center">
        <span className="w-12 h-12 shrink-0 rounded-full bg-surface text-bahaya flex items-center justify-center"><WifiOff className="w-6 h-6 shrink-0" /></span>
        <p className="w-full text-base font-semibold">{t("Couldn't load vendors")}</p>
        <p className="w-full text-sm text-body">{t('Check your internet connection and try again.')}</p>
        <Button variant="secondary" onClick={() => swap('/')}><RotateCcw className="w-4 h-4 shrink-0" />{t('Try again')}</Button>
      </div>
    </div>
  );
}

export default function HomeScreen() {
  const { demo: demoMode, t } = usePrefs();
  const demo = demoMode ? useRoute().q.get('demo') : null;
  const { s } = useStore();
  const featured = s.featured.map(id => VENDORS.find(v => v.id === id)).filter(v => v !== undefined).map(v => ({ ...v, km: kmFrom(v, s.event?.place) }));
  const featuredIds = new Set(featured.map(v => v.id));
  // distances from the event town, deduped against WEEV Picks above
  const near = VENDORS.map(v => ({ ...v, km: kmFrom(v, s.event?.place) })).filter(v => v.km <= 30 && !featuredIds.has(v.id)).sort((a, b) => b.rating - a.rating || b.reviews - a.reviews).slice(0, 6);
  const urgent = s.authed ? notices(s.bookings, s.invitation, s.rsvps).filter(n => n.urgent) : [];
  // overdue outranks due-soon, and uses the same colour as Notifications
  const alert = urgent.find(n => n.kind === 'overdue') ?? urgent[0];
  const late = alert?.kind === 'overdue';
  return (
    <div className="w-full flex flex-col">
      <Hero />
      {demo === 'loading' ? <HomeSkeleton /> : demo === 'error' ? <HomeError /> : <div className="w-full flex flex-col gap-8 p-4">
        {alert && (
          <button onClick={() => nav(alert.to)} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-2xl border text-left', PRESS, late ? 'bg-bahaya-50 border-bahaya/30' : 'bg-amaran-50 border-amaran/30')}>
            <AlertTriangle className={cx('w-5 h-5 shrink-0', late ? 'text-bahaya' : 'text-amaran')} />
            <span className="flex-1 min-w-0 text-sm font-semibold text-ink">
              {alert.kind === 'deposit'
                ? (alert.days <= 0
                  ? t('{vendor} accepted: pay the booking fee today', { vendor: alert.vendor ?? '' })
                  : alert.days === 1
                    ? t('{vendor} accepted: pay the booking fee in 1 day', { vendor: alert.vendor ?? '' })
                    : t('{vendor} accepted: pay the booking fee in {days} days', { vendor: alert.vendor ?? '', days: alert.days }))
                : (-alert.days === 1
                  ? t('{label} for {vendor} is 1 day overdue', { label: t(alert.label ?? ''), vendor: alert.vendor ?? '' })
                  : t('{label} for {vendor} is {days} days overdue', { label: t(alert.label ?? ''), vendor: alert.vendor ?? '', days: -alert.days }))}
            </span>
            <ChevronRight className={cx('w-5 h-5 shrink-0', late ? 'text-bahaya' : 'text-amaran')} />
          </button>
        )}
        <section className="w-full flex flex-col gap-3">
          <SectionHead title={t('Plan any celebration')} link={t('Start')} to="/majlis/baru" />
          <div className="w-full flex flex-row gap-2.5 overflow-x-auto pb-1">
            {EVENT_TYPES.map(et => (
              <button
                key={et.id}
                onClick={() => nav(et.to)}
                className={cx('w-[128px] shrink-0 flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-surface shadow-card text-center hover:bg-sunk/40', PRESS)}
              >
                <TempaPose pose={et.pose} size={52} alt="" className="rounded-xl" />
                <span className="w-full text-sm font-bold text-ink leading-tight">{t(et.label)}</span>
                <span className="w-full text-[11px] text-muted leading-tight">{t(et.sub)}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="w-full flex flex-col gap-3">
          <SectionHead title={t('Categories')} link={t('View all')} to="/cari" />
          <div className="w-full grid grid-cols-4 gap-2">
            {CATS.map(c => (
              <button key={c.id} onClick={() => nav('/cari?cat=' + c.id)} className={cx('w-full flex flex-col items-center gap-1.5 p-2 rounded-2xl bg-surface shadow-card text-center hover:bg-sunk/40', PRESS)}>
                <img src={`img/cat/${c.art}.png`} alt="" className="w-14 h-14 shrink-0 object-contain" style={{ filter: 'drop-shadow(0 6px 6px rgba(46,23,65,.20))' }}
                  onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />
                <span className="w-full text-xs leading-4 font-semibold text-ink">{t(c.name)}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="w-full flex flex-col gap-3">
          <SectionHead title={t('Watch inspiration')} link={t('View all')} to="/inspirasi" />
          <div className="w-full flex flex-row gap-3 overflow-x-auto">
            {REELS.slice(0, 4).map(r => (
              <button key={r.id} onClick={() => nav('/inspirasi?v=' + r.id)} className={cx('relative w-[132px] h-[200px] shrink-0 rounded-2xl overflow-hidden bg-malam text-left text-white', PRESS)}>
                <img src={r.poster} alt="" className="absolute inset-0 w-full h-full object-cover" />
                <span className="absolute inset-0 p-2.5 flex flex-col justify-between" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.25) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,.7) 100%)' }}>
                  <span className="w-fit flex flex-row items-center gap-1 text-xs font-semibold"><Play className="w-3.5 h-3.5 shrink-0 fill-white" />{r.views}</span>
                  <span className="w-full flex flex-col gap-0.5">
                    <span className="w-full text-[13px] leading-4 font-semibold">{r.title}</span>
                    <span className="w-full text-[11px] text-white/80">{vendorById(r.vendorId)?.name}</span>
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 17 Nov team spec: Vendor Advertising / Promo Flyer Wall */}
        {s.promos.length > 0 && (
          <section className="w-full flex flex-col gap-3">
            <div className="w-full flex flex-row items-center gap-2">
              <span className="flex-1 min-w-0 flex flex-row items-center gap-2">
                <Megaphone className="w-5 h-5 shrink-0 text-emas-teks" />
                <h2 className="flex-1 min-w-0 font-display text-xl leading-[26px] font-bold tracking-[-0.01em] text-ink">{t('Vendor Promos & Deals')}</h2>
              </span>
              <span className="w-fit shrink-0 px-2.5 py-1 rounded-full bg-emas-50 text-[11px] font-bold text-emas-teks">{t('Pro Sponsored')}</span>
            </div>
            <div className="w-full flex flex-row gap-3 overflow-x-auto pb-1">
              {s.promos.map(ad => {
                const v = vendorById(ad.vendorId);
                if (!v || v.suspended) return null;
                return (
                  <button
                    key={ad.id}
                    onClick={() => nav(`/vendor/${ad.vendorId}`)}
                    className="relative w-[272px] h-[164px] shrink-0 rounded-2xl overflow-hidden bg-hijau text-left text-white"
                  >
                    <img src={ad.img} alt={ad.title} className="absolute inset-0 w-full h-full object-cover" />
                    <span
                      className="absolute inset-0 p-3.5 flex flex-col justify-between"
                      style={{ background: 'linear-gradient(180deg, rgba(46,23,65,.35) 0%, rgba(46,23,65,.18) 32%, rgba(46,23,65,.9) 100%)' }}
                    >
                      <span className="w-full flex flex-row items-center justify-between gap-2">
                        <span className="w-fit px-2.5 py-1 rounded-full bg-emas text-ink text-[11px] font-extrabold tracking-wide">{ad.badge}</span>
                        <span className="w-fit text-[11px] font-semibold text-white/85">{t('Ends {date}', { date: fmtDate(ad.validUntil) })}</span>
                      </span>
                      <span className="w-full flex flex-col gap-0.5">
                        <span className="w-full text-[15px] leading-5 font-extrabold">{ad.title}</span>
                        <span className="w-full text-xs text-white/85 line-clamp-1">{ad.subtitle}</span>
                        <span className="w-full flex flex-row items-center justify-between pt-1 text-[11px] font-bold text-emas">
                          <span className="truncate">{v.name}</span>
                          <span className="shrink-0">{t('View vendor →')}</span>
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* A-6.0: featured vendors are picked by the WEEV editorial team in the admin console */}
        {featured.length > 0 && <section className="w-full flex flex-col gap-3">
          <SectionHead title={t('WEEV Picks')} link={t('View all')} to="/cari?sort=top" />
          <div className="w-full flex flex-row gap-3 overflow-x-auto">{featured.map(v => <MiniVendorCard key={v.id} v={v} />)}</div>
        </section>}

        <section className="w-full flex flex-col gap-3">
          <SectionHead title={t('Verified vendors nearby')} link={t('View all')} to="/cari?sort=top&km=30" />
          <div className="w-full flex flex-row gap-3 overflow-x-auto">{near.map(v => <MiniVendorCard key={v.id} v={v} />)}</div>
        </section>

        <section className="w-full flex flex-col gap-3.5 p-4 rounded-2xl bg-surface shadow-card" aria-label={t('Why WEEV')}>
          {TRUST.map(({ Icon, t: title, d }) => (
            <div key={title} className="w-full flex flex-row items-start gap-3">
              <span className="w-9 h-9 shrink-0 rounded-full bg-sunk text-hijau flex items-center justify-center"><Icon className="w-[18px] h-[18px] shrink-0" /></span>
              <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                <span className="w-full text-sm font-semibold text-ink">{t(title)}</span>
                <span className="w-full text-[13px] text-body">{t(d, { pct: BOOKING_FEE_PCT })}</span>
              </span>
            </div>
          ))}
        </section>
      </div>}
    </div>
  );
}
