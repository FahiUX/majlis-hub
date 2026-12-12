import { AlertCircle, Pencil, Bookmark, CalendarHeart, ChevronRight, LogIn, MailOpen, MapPin, PiggyBank, Plus, ReceiptText, Users } from 'lucide-react';
import { CATS, catById, vendorById } from '../../data/mock';
import type { Booking, CategoryId } from '../../data/types';
import { TODAY, daysBetween, useStore } from '../../store';
import { nav } from '../../router';
import { Button, Divider, EmptyState, Img, Pill, StatusChip, fmtDate, rm, PageTitle, Countdown, WeaveRibbon } from '../../components/ui';
import { DEAD, liveStatus, plan } from '../tabung/calc';
import { OPEN, effective } from '../booking/money';
import { CatArt } from './CatArt';
import MoneyBar from '../booking/MoneyBar';
import { CustomChecklist } from './CustomChecklist';
import { useT } from '../../prefs';

export default function PlannerScreen() {
  const { s } = useStore();
  const t = useT();
  const e = s.event;

  if (!s.authed) {
    return (
      <Page>
        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <p className="w-full text-base font-semibold">{t('Sign in to plan your event')}</p>
          <p className="w-full text-sm text-body">{t('Checklist, budget, digital invitation and savings, all in one place.')}</p>
          <Button onClick={() => nav('/masuk?next=/majlis')}><LogIn className="w-4 h-4 shrink-0" />{t('Sign in')}</Button>
        </div>
      </Page>
    );
  }
  if (!e) {
    return (
      <Page>
        <EmptyState pose="checklist" title={t('No event yet')} body={t('Create your event and we will recommend vendor packages that fit your budget.')}
          action={<Button onClick={() => nav('/majlis/baru')}><Plus className="w-4 h-4 shrink-0" />{t('Create event')}</Button>} />
      </Page>
    );
  }

  const days = Math.max(0, daysBetween(TODAY, e.date));
  const [day1, day2] = e.type === 'Wedding' || e.type === 'Perkahwinan' ? [t('Solemnization'), t('Reception')] : [t('Day 1'), t('Day 2')];
  const bookingFor = (c: CategoryId): Booking | undefined =>
    [...s.bookings].reverse().find(b => vendorById(b.vendorId)?.cat === c && !DEAD.includes(liveStatus(b))) ??
    [...s.bookings].reverse().find(b => vendorById(b.vendorId)?.cat === c);
  const done = e.cats.filter(c => { const b = bookingFor(c); return !!b && ['confirmed', 'completed', 'reviewed'].includes(liveStatus(b)); }).length;
  const hadir = s.rsvps.filter(r => r.attending).reduce((t, r) => t + r.count, 0);
  const { monthly } = plan(s.bookings, s.tabung);

  return (
    <Page>
      <section className="w-full flex flex-col gap-4 p-5 rounded-3xl bg-surface shadow-card">
        <div className="w-full flex flex-row items-center gap-3">
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <p className="w-full text-xs font-semibold text-hijau">{t(e.type)}</p>
            <h2 className="w-full font-display text-[28px] leading-[34px] font-extrabold">{t(e.name)}</h2>
          </div>
          <Countdown days={days} pct={e.cats.length ? (done / e.cats.length) * 100 : 0} />
        </div>
        <div className="w-full flex flex-col gap-1.5">
          <WeaveRibbon done={done} total={e.cats.length} />
          <span className="w-full text-xs font-semibold text-muted num">{t('{done}/{total} vendors confirmed', { done, total: e.cats.length })}</span>
        </div>
        <div className="w-full flex flex-row flex-wrap items-center gap-x-4 gap-y-1 text-sm text-body">
          <span className="inline-flex flex-row items-center gap-1.5 w-fit"><CalendarHeart className="w-4 h-4 shrink-0" />{e.date2 ? `${day1} ${fmtDate(e.date, true)} · ${day2} ${fmtDate(e.date2, true)}` : fmtDate(e.date, true)}</span>
          <span className="inline-flex flex-row items-center gap-1.5 w-fit"><MapPin className="w-4 h-4 shrink-0" />{e.place}</span>
          <span className="inline-flex flex-row items-center gap-1.5 w-fit"><Users className="w-4 h-4 shrink-0" />{t('{pax} guests', { pax: e.pax })}</span>
        </div>
        <MoneyBar bookings={s.bookings} budget={e.budget} />
      </section>

      <div className="w-full flex flex-row items-stretch gap-3">
        <Shortcut icon={<MailOpen className="w-5 h-5 shrink-0" />} title={t('Invitation (Kad)')} value={t('{n} attending', { n: hadir })} onClick={() => nav('/kad')} />
        <Shortcut icon={<PiggyBank className="w-5 h-5 shrink-0" />} title={t('Savings (Tabung)')} value={monthly ? t('{amount}/mo', { amount: rm(monthly) }) : t('No payments')} onClick={() => nav('/tabung')} />
        <Shortcut icon={<ReceiptText className="w-5 h-5 shrink-0" />} title={t('Bookings')} value={t('{n} active', { n: s.bookings.filter(b => OPEN.includes(effective(b))).length })} onClick={() => nav('/tempahan')} />
      </div>
      {/* C-9.1 edge: more guests said Attending than the event was planned for */}
      {hadir > e.pax && (
        <button role="alert" onClick={() => nav('/kad/rsvp')} className="w-full flex flex-row items-center gap-3 p-4 rounded-2xl bg-amaran-50 border border-amaran/30 text-left">
          <AlertCircle className="w-5 h-5 shrink-0 text-amaran" />
          <span className="flex-1 min-w-0 text-sm font-semibold text-ink">{t('{hadir} guests confirmed attending, exceeding your {pax}-guest plan. Update your guest count or review your vendors.', { hadir, pax: e.pax })}</span>
          <ChevronRight className="w-5 h-5 shrink-0 text-amaran" />
        </button>
      )}

      <section className="w-full flex flex-col gap-3">
        <div className="w-full flex flex-row items-center gap-2">
          <h2 className="flex-1 min-w-0 text-xl font-semibold">{t('Checklist')}</h2>
          <span className="w-fit shrink-0 text-sm text-muted num">{t('{done}/{total} confirmed', { done, total: e.cats.length })}</span>
        </div>
        <div className="w-full flex flex-col rounded-2xl bg-surface shadow-card overflow-hidden">
          {CATS.filter(c => e.cats.includes(c.id)).map((c, i) => {
            const b = bookingFor(c.id);
            const sv = e.shortlist[c.id] ? vendorById(e.shortlist[c.id]!) : undefined;
            const v = b ? vendorById(b.vendorId) : sv;
            const row = (
              <>
                {/* the chosen vendor's photo once there is one; category art until then */}
                {v ? <Img src={v.img} cat={v.cat} alt="" className="w-10 h-10 shrink-0 rounded-full" /> : <CatArt art={c.art} size={40} />}
                <div className="flex-1 min-w-0 flex flex-col gap-1 text-left">
                  <span className="w-full text-[15px] font-semibold">{t(c.name)}</span>
                  {v && <span className="w-full text-sm text-muted">{v.name}</span>}
                  <span className="w-fit">{b ? <StatusChip s={liveStatus(b)} /> : sv ? <Pill><Bookmark className="w-3.5 h-3.5 shrink-0" />{t('Shortlisted')}</Pill> : <Pill tone="muted">{t('Not started')}</Pill>}</span>
                  {b && b.date !== e.date && <span className="w-full text-xs text-amaran">{t('Different booking date: {date}', { date: fmtDate(b.date) })}</span>}
                </div>
              </>
            );
            return (
              <div key={c.id} className="w-full flex flex-col">
                {i > 0 && <Divider />}
                {b && !DEAD.includes(liveStatus(b)) ? (
                  <button onClick={() => nav('/tempahan/' + b.id)} className="w-full flex flex-row items-center gap-3 p-4 hover:bg-sunk" aria-label={t('{cat}: view booking', { cat: t(c.name) })}>
                    {row}<ChevronRight className="w-5 h-5 shrink-0 text-muted" />
                  </button>
                ) : (
                  <div className="w-full flex flex-row items-center gap-3 p-4">
                    {row}
                    <Button variant="secondary" aria-label={sv ? t('View {name}', { name: sv.name }) : t('Find {cat}', { cat: t(c.name) })} onClick={() => nav(sv ? '/vendor/' + sv.id : `/cari?cat=${c.id}&from=majlis`)}>{sv ? t('View') : t('Find')}</Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      <p className="w-full text-xs text-muted">{t('Categories in this event: {list}.', { list: e.cats.map(c => t(catById(c).name)).join(', ') })}</p>
      <CustomChecklist />
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  const t = useT();
  return (
    <div className="w-full flex flex-col gap-5 p-5">
      <div className="w-full flex flex-row items-center gap-2">
        <PageTitle className="flex-1 min-w-0 w-auto">{t('My Event')}</PageTitle>
        <Button variant="ghost" className="px-3!" onClick={() => nav('/majlis/baru')}><Pencil className="w-4 h-4 shrink-0" />{t('Edit event')}</Button>
      </div>
      {children}
    </div>
  );
}

function Shortcut({ icon, title, value, onClick }: { icon: React.ReactNode; title: string; value: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex-1 min-w-0 flex flex-col items-start gap-2 p-3 rounded-2xl bg-surface shadow-card text-left hover:bg-sunk">
      <span className="w-9 h-9 shrink-0 rounded-full bg-sunk text-hijau flex items-center justify-center">{icon}</span>
      <span className="w-full text-sm font-semibold">{title}</span>
      <span className="w-full text-xs text-muted num">{value}</span>
    </button>
  );
}
