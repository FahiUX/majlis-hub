import { useEffect, useState } from 'react';
import { ChevronLeft, Clock, Copy, Flag, Heart, MapPin, MessageCircle, RotateCcw, Share2, ShieldCheck, Check, Sparkles } from 'lucide-react';
import { useStore, toggle, TODAY } from '../../store';
import { back, nav, swap, useRoute } from '../../router';
import { catById, fromPrice, kmFrom, vendorById } from '../../data/mock';
import { Button, EmptyState, Img, Pill, Sheet, Stars, TopBar, VerifiedBadge, cx, fmtDate, rm } from '../../components/ui';
import { AboutTab, PackagesTab, PortfolioTab, ReviewsTab } from './VendorTabs';
import BookSheet from './BookSheet';
import { DEAD, effective } from '../booking/money';
import { usePrefs, useT } from '../../prefs';


const TABS = [['pakej', 'Packages'], ['ulasan', 'Reviews'], ['portfolio', 'Portfolio'], ['tentang', 'About']] as const;

export default function VendorScreen({ id }: { id?: number | string }) {
  const { s, set, toast } = useStore();
  const { t, demo: demoOn } = usePrefs();
  const r = useRoute();
  const v = vendorById(Number(id));
  const [verify, setVerify] = useState(false);
  const [book, setBook] = useState(r.q.get('book') === '1');
  // login returns here with ?book=1 after the screen already mounted, so react to the query too
  const wantBook = r.q.get('book') === '1';
  useEffect(() => { if (wantBook) setBook(true); }, [wantBook]);
  const [pkgId, setPkgId] = useState<string | undefined>();
  const [share, setShare] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportWhy, setReportWhy] = useState('');
  const [reportDetail, setReportDetail] = useState('');

  // ?demo=loading|error previews only when demo mode is on
  const demo = demoOn ? r.q.get('demo') : null;
  if (demo === 'loading') return <VendorSkeleton />;
  if (demo === 'error') return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Vendor profile')} fallback="/cari" />
      <EmptyState pose="head-scratch" title={t("Couldn't load profile")} body={t('Check your internet connection and try again.')}
        action={<Button onClick={() => swap(`/vendor/${id}`)}><RotateCcw className="w-4 h-4 shrink-0" />{t('Try again')}</Button>} />
    </div>
  );
  if (!v) return <EmptyState pose="head-scratch" title={t('Vendor not found')} body={t('This vendor may no longer be active.')} action={<Button onClick={() => nav('/cari')}>{t('Browse other vendors')}</Button>} />;
  // C-2.0 Error: suspended listing reached from an old link
  if (v.suspended) return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Vendor profile')} fallback="/cari" />
      <EmptyState pose="sleeping-nest" title={t('This vendor is currently unavailable')}
        body={t('This listing is under review by the WEEV team. Existing bookings are not affected.')}
        action={<Button onClick={() => nav(`/cari?cat=${v.cat}`)}>{t('Browse similar vendors')}</Button>} />
    </div>
  );
  // v.rating / v.reviews already include reviews written in the app (applyOverlay)
  const score = v;
  const link = `${location.origin}${location.pathname}#/vendor/${v.id}`;
  const quote = () => nav(`/mesej/${v.id}?draft=${encodeURIComponent(t('Hi, could you share a quote for {date}, {pax} guests?', { date: s.event ? fmtDate(s.event.date) : t('my event date'), pax: s.event?.pax ?? 300 }))}`);

  const tab = r.q.get('tab') ?? 'pakej';
  const saved = s.saved.includes(v.id);
  const onSave = () => {
    if (!s.authed) return nav(`/masuk?next=${encodeURIComponent(`/vendor/${v.id}`)}`);
    set(p => ({ saved: toggle(p.saved, v.id) }));
    toast(saved ? t('Removed from saved list') : t('Saved to your list'));
  };
  const copy = () => { navigator.clipboard?.writeText(link).catch(() => undefined); setShare(false); toast(t('Link copied')); };
  const mine = s.authed ? s.bookings.find(b => b.vendorId === v.id && !DEAD.includes(effective(b)) && b.date >= TODAY) : undefined;
  const openBook = (pid?: string) => {
    if (!s.authed) return nav(`/masuk?next=${encodeURIComponent(`/vendor/${v.id}?book=1`)}`);
    if (mine) return nav(`/tempahan/${mine.id}`);
    setPkgId(pid); setBook(true);
  };

  return (
    <div className="w-full flex flex-col">
      {/* gallery: swipe row + ONE overlay for the actions */}
      <div className="relative w-full aspect-[4/3] shrink-0">
        <div className="absolute inset-0 flex flex-row overflow-x-auto snap-x snap-mandatory">
          {v.gallery.map((g, i) => <Img key={i} src={g} cat={v.cat} alt={t('{name}, photo {n}', { name: v.name, n: i + 1 })} className="w-full h-full shrink-0 snap-center" />)}
        </div>
        <div className="absolute inset-0 p-3 flex flex-col justify-between pointer-events-none">
          <div className="w-full flex flex-row items-center justify-between">
            <button aria-label={t('Back')} onClick={() => back('/cari')} className="pointer-events-auto w-11 h-11 shrink-0 rounded-full bg-white/95 shadow-float flex items-center justify-center"><ChevronLeft className="w-6 h-6 shrink-0" /></button>
            <div className="w-fit flex flex-row items-center gap-2">
              <button aria-label={t('Report vendor')} onClick={() => setReportOpen(true)} className="pointer-events-auto w-11 h-11 shrink-0 rounded-full bg-white/95 shadow-float flex items-center justify-center"><Flag className="w-4 h-4 shrink-0 text-bahaya" /></button>
              <button aria-label={t('Share')} onClick={() => setShare(true)} className="pointer-events-auto w-11 h-11 shrink-0 rounded-full bg-white/95 shadow-float flex items-center justify-center"><Share2 className="w-5 h-5 shrink-0" /></button>
              <button aria-label={saved ? t('Remove from saved') : t('Save')} aria-pressed={saved} onClick={onSave} className="pointer-events-auto w-11 h-11 shrink-0 rounded-full bg-white/95 shadow-float flex items-center justify-center"><Heart className={cx('w-5 h-5 shrink-0', saved ? 'fill-bahaya text-bahaya' : '')} /></button>
            </div>
          </div>
          <div className="w-full flex flex-row items-center justify-between">
            <Pill tone="white">{t(catById(v.cat).name)}</Pill>
            <Pill tone="white">{t('{n} photos · swipe', { n: v.gallery.length })}</Pill>
          </div>
        </div>
      </div>

      <div className="w-full flex flex-col gap-4 p-5">
        <div className="w-full flex flex-col gap-2">
          <h1 className="w-full text-2xl leading-[30px] font-bold">{v.name}</h1>
          <div className="w-full flex flex-row flex-wrap items-center gap-2">
            <button onClick={() => setVerify(true)} className="relative w-fit before:absolute before:-inset-y-2.5 before:-inset-x-1" aria-label={t('What we verify')}>
              <VerifiedBadge v={v} />
            </button>
            {v.isNew && <Pill tone="hijau"><Sparkles className="w-3.5 h-3.5 shrink-0" />{t('New on WEEV')}</Pill>}
          </div>
        </div>
        {score.reviews === 0 ? (
          <p className="w-full text-sm text-body">{t('No reviews yet. Newly verified vendor — be among the first to book.')}</p>
        ) : (
          <div className="w-full flex flex-row items-center gap-4">
            <span className="w-fit font-display text-5xl leading-[52px] font-extrabold num">{score.rating.toFixed(1)}</span>
            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <Stars n={score.rating} size={16} />
              <span className="w-full text-sm text-body">{t('{n} verified reviews', { n: score.reviews })}</span>
            </div>
          </div>
        )}
        <div className="w-full flex flex-row flex-wrap items-center gap-4 text-sm text-body">
          <span className="w-fit flex flex-row items-center gap-1.5"><MapPin className="w-4 h-4 shrink-0" />{v.area} · {kmFrom(v, s.event?.place)} km</span>
          <span className="w-fit flex flex-row items-center gap-1.5"><Clock className="w-4 h-4 shrink-0" />{t('Usually replies within {time}', { time: t(v.reply) })}</span>
        </div>
      </div>

      <div role="tablist" aria-label={t('Vendor details')} className="sticky top-0 z-10 w-full flex flex-row bg-kertas border-b border-line">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => swap(`/vendor/${v.id}?tab=${k}`)}
            className={cx('relative flex-1 min-w-0 flex flex-col items-center py-3.5 leading-5 text-sm font-semibold', tab === k ? 'text-hijau' : 'text-muted')}>
            {t(l)}
            {tab === k && <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-hijau" />}
          </button>
        ))}
      </div>

      <div className="w-full flex flex-col gap-5 p-5">
        {tab === 'pakej' && <PackagesTab v={v} onBook={openBook} onQuote={quote} />}
        {tab === 'ulasan' && <ReviewsTab v={v} score={score} />}
        {tab === 'portfolio' && <PortfolioTab v={v} />}
        {tab === 'tentang' && <AboutTab v={v} />}
      </div>

      <div className="sticky bottom-0 z-10 w-full flex flex-row items-center gap-3 p-4 bg-surface shadow-float">
        <div className="flex-1 min-w-0 flex flex-col">
          <span className="w-full text-xs text-muted">{t('from')}</span>
          <span className="w-full text-lg font-bold num">{rm(fromPrice(v))}</span>
        </div>
        {mine
          ? <Button onClick={() => nav(`/tempahan/${mine.id}`)}>{t('View your booking')}</Button>
          : <Button onClick={() => openBook()}>{s.authed ? t('Send request') : t('Sign in to book')}</Button>}
      </div>

      <Sheet open={verify} onClose={() => setVerify(false)} title={t('What we verify')}>
        <p className="w-full text-sm text-body">{t('The WEEV team verifies every vendor before they can accept bookings.')}</p>
        {[
          v.freelancer ? 'IC matches name and phone number' : 'SSM registration matches business name',
          'Portfolio photos are real work',
          'Packages and pricing are displayed transparently',
          'Reviews come only from customers who completed a booking',
        ].map(x => (
          <div key={x} className="w-full flex flex-row items-center gap-3">
            <span className="w-8 h-8 shrink-0 rounded-full bg-sunk text-hijau flex items-center justify-center"><Check className="w-4 h-4 shrink-0" /></span>
            <span className="flex-1 min-w-0 text-sm">{t(x)}</span>
          </div>
        ))}
        <div className="w-full flex flex-row items-center gap-2 p-3 rounded-xl bg-sunk text-sm text-hijau">
          <ShieldCheck className="w-4 h-4 shrink-0" /><span className="flex-1 min-w-0">{t('Verified since {date}', { date: t(v.since) })}</span>
        </div>
      </Sheet>
      <Sheet open={share} onClose={() => setShare(false)} title={t('Share {name}', { name: v.name })}>
        <a href={`https://wa.me/?text=${encodeURIComponent(t('{name} on WEEV — verified, from {price}. {link}', { name: v.name, price: rm(fromPrice(v)), link }))}`} target="_blank" rel="noreferrer" onClick={() => setShare(false)}
          className="w-full flex flex-row items-center justify-center gap-2 px-5 py-3.5 leading-5 rounded-[10px] bg-hijau text-white text-[15px] font-semibold">
          <MessageCircle className="w-4 h-4 shrink-0" />{t('Share on WhatsApp')}
        </a>
        <Button variant="secondary" onClick={copy} className="w-full"><Copy className="w-4 h-4 shrink-0" />{t('Copy link')}</Button>
      </Sheet>
      <BookSheet v={v} open={book} initialPkg={pkgId} onClose={() => { setBook(false); if (wantBook) { r.q.delete('book'); swap(r.path + (r.q.toString() ? '?' + r.q : '')); } }} />
      <Sheet
        open={reportOpen}
        onClose={() => { setReportOpen(false); setReportWhy(''); setReportDetail(''); }}
        title={t('Report {name}', { name: v.name })}
        footer={
          <>
            <Button variant="secondary" block onClick={() => setReportOpen(false)}>{t('Cancel')}</Button>
            <Button
              variant="danger"
              block
              disabled={!reportWhy}
              onClick={() => {
                const nextId = `VR-${101 + s.vendorReports.length}`;
                set(p => ({
                  vendorReports: [
                    { id: nextId, vendorId: v.id, reason: reportWhy, detail: reportDetail.trim() || undefined, reporter: p.userName || 'User', at: TODAY, status: 'open' },
                    ...p.vendorReports,
                  ],
                }));
                setReportOpen(false);
                setReportWhy('');
                setReportDetail('');
                toast(t('Vendor report submitted to the WEEV team for review.'));
              }}
            >
              {reportWhy ? t('Submit report') : t('Pick a reason')}
            </Button>
          </>
        }
      >
        <p className="w-full text-sm text-body">{t('Help us keep WEEV scam-free. Vendors found committing fraud will be suspended immediately.')}</p>
        <div role="radiogroup" aria-label={t('Vendor report reason')} className="w-full flex flex-col gap-2">
          {[
            'Stolen portfolio / photos from another vendor',
            'Asked me to pay a different account',
            'Scam / identity impersonation',
            'Unprofessional / failed to show up',
            'Other',
          ].map(rs => (
            <label key={rs} className={cx('w-full flex flex-row items-center gap-3 p-3.5 rounded-xl border cursor-pointer', reportWhy === rs ? 'border-2 border-bahaya bg-bahaya-50' : 'border-line bg-surface')}>
              <input type="radio" name="vendor-report" checked={reportWhy === rs} onChange={() => setReportWhy(rs)} className="w-5 h-5 shrink-0 accent-bahaya" />
              <span className="flex-1 min-w-0 text-sm">{t(rs)}</span>
            </label>
          ))}
        </div>
        <textarea
          value={reportDetail}
          onChange={e => setReportDetail(e.target.value)}
          rows={3}
          placeholder={t('Additional details (optional — e.g., original portfolio link or screenshots)')}
          className="w-full px-3.5 py-3 bg-surface rounded-[10px] text-[15px] resize-none field"
        />
      </Sheet>
    </div>
  );
}

/** C-2.0 Loading: same shapes as the real profile (?demo=loading) */
function VendorSkeleton() {
  const t = useT();
  return (
    <div className="w-full flex flex-col" aria-busy="true" aria-label={t('Loading vendor profile')}>
      <div className="w-full aspect-[4/3] shrink-0 skeleton" />
      <div className="w-full flex flex-col gap-3 p-5">
        <div className="w-2/3 h-7 rounded-xl skeleton" />
        <div className="w-24 h-6 rounded-full skeleton" />
        <div className="w-full flex flex-row items-center gap-4"><div className="w-16 h-12 rounded-xl skeleton" /><div className="flex-1 min-w-0 h-5 rounded-xl skeleton" /></div>
        {[0, 1].map(i => <div key={i} className="w-full h-36 rounded-2xl skeleton" />)}
      </div>
    </div>
  );
}
