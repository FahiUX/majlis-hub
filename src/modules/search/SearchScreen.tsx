import { useEffect, useRef, useState } from 'react';
import { Clock, MapPin, RotateCcw, Search, SlidersHorizontal, Store, Tag, X } from 'lucide-react';
import { useStore } from '../../store';
import { nav, swap, useRoute } from '../../router';
import { Button, Chip, EmptyState, PRESS, cx, fmtDate, rm } from '../../components/ui';
import { CATS, catById, vendorById } from '../../data/mock';
import VendorCard from './VendorCard';
import FilterSheet from './FilterSheet';
import CompareTray from './CompareTray';
import { usePrefs, useT } from '../../prefs';
import { PRICE_MAX, RADII, originOf, readFilters, search, suggest, writeFilters, type Filters } from './searchLogic';

function Skeleton() {
  const t = useT();
  return (
    <div className="w-full flex flex-col gap-6" aria-label={t('Loading')}>
      {[0, 1].map(i => (
        <div key={i} className="w-full flex flex-col gap-3">
          <div className="w-full aspect-[4/3] rounded-xl skeleton" />
          <div className="w-[60%] h-4 rounded-full skeleton" />
          <div className="w-[40%] h-3 rounded-full skeleton" />
        </div>
      ))}
    </div>
  );
}

export default function SearchScreen() {
  const { q } = useRoute();
  const { s, set, toast } = useStore();
  const { t, demo } = usePrefs();
  const ev = s.event;
  const f = readFilters(q);
  const ctx = { place: ev?.place, date: ev?.date };
  const origin = originOf(f, ev?.place);
  const go = (patch: Partial<Filters>) => swap(writeFilters({ ...f, ...patch }));
  const [text, setText] = useState(f.q);
  const [focused, setFocused] = useState(q.get('focus') === '1');
  const [sheet, setSheet] = useState(false);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const wantFocus = q.get('focus') === '1';
  const qs = q.toString();
  // a new search URL (chip, link, back) leaves suggestion mode unless it asks for focus
  useEffect(() => { if (wantFocus) { setFocused(true); input.current?.focus(); } else { setFocused(false); setText(f.q); } }, [qs, wantFocus]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setLoading(true); const tm = setTimeout(() => setLoading(false), 400); return () => clearTimeout(tm); }, [f.cat]);

  const results = search(f, ctx);
  const sugg = suggest(text, t);
  const submit = (value: string) => {
    const v = value.trim();
    setFocused(false); input.current?.blur();
    if (v) set(p => ({ recent: [v, ...p.recent.filter(r => r !== v)].slice(0, 5) }));
    go({ q: v });
  };
  const pickCat = (id: Filters['cat']) => { setText(''); setFocused(false); go({ cat: id, q: '' }); };

  const active: { label: string; clear: Partial<Filters> }[] = [
    ...(f.state ? [{ label: f.town ?? f.state, clear: { state: null, town: null } }] : f.km !== 70 ? [{ label: `${f.km} km`, clear: { km: 70 } }] : []),
    ...(f.free && ev && !f.fromMajlis ? [{ label: t('Free {date}', { date: fmtDate(ev.date) }), clear: { free: false } }] : []),
    ...(f.pax && !f.fromMajlis ? [{ label: t('{n} guests', { n: f.pax }), clear: { pax: 0 } }] : []),
    ...(f.halal ? [{ label: t('Halal'), clear: { halal: false } }] : []),
    ...(f.min > 0 || f.max < PRICE_MAX ? [{ label: `${rm(f.min)} – ${rm(f.max)}`, clear: { min: 0, max: PRICE_MAX } }] : []),
    ...(f.r4 ? [{ label: t('Rated 4+'), clear: { r4: false } }] : []),
    ...(f.sort !== 'near' ? [{ label: f.sort === 'top' ? t('Top rated') : t('Lowest price'), clear: { sort: 'near' as const } }] : []),
    ...(f.q ? [{ label: `"${f.q}"`, clear: { q: '' } }] : []),
  ];
  // planner link (?from=majlis): fill in the event's date and guests once, then the URL holds them
  useEffect(() => {
    if (f.fromMajlis && ev && !q.has('free') && !q.has('pax')) swap(writeFilters({ ...f, free: true, pax: ev.pax }));
  }, [f.fromMajlis]); // eslint-disable-line react-hooks/exhaustive-deps
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => { chips.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [f.cat]);
  const nextKm = RADII.find(k => k > f.km);
  const isError = demo && q.get('demo') === 'error';

  // finish the save a guest started before logging in (?save=<id> comes back from /masuk)
  const pendingSave = Number(q.get('save'));
  useEffect(() => {
    if (!pendingSave || !s.authed) return;
    set(p => (p.saved.includes(pendingSave) ? {} : { saved: [...p.saved, pendingSave] })); // idempotent: effects can run twice
    toast(t('Saved to shortlist'));
    const rest = new URLSearchParams(q); rest.delete('save');
    swap('/cari' + (rest.toString() ? '?' + rest.toString() : ''));
  }, [pendingSave, s.authed]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="w-full flex-1 flex flex-col">
      <h1 className="sr-only">{t('Search vendors')}</h1>
      <div className="sticky top-0 z-20 w-full flex flex-col gap-3 px-4 py-3 bg-kertas/95 backdrop-blur">
        <form role="search" onSubmit={e => { e.preventDefault(); submit(text); }} className="w-full flex flex-row items-center gap-2">
          <label className="flex-1 min-w-0 flex flex-row items-center gap-2 px-3.5 py-2.5 rounded-full bg-surface field-within">
            <Search className="w-5 h-5 shrink-0 text-muted" />
            <input ref={input} value={text} onChange={e => setText(e.target.value)} onFocus={() => setFocused(true)} enterKeyHint="search"
              placeholder={t('Search vendors, categories, areas')} aria-label={t('Search vendors')} className="flex-1 min-w-0 bg-transparent outline-none text-[15px] leading-6 placeholder:text-muted" />
            {text && <button type="button" aria-label={t('Clear search')} onClick={() => { setText(''); input.current?.focus(); }} className="w-11 h-11 -my-2.5 -mr-2.5 shrink-0 flex items-center justify-center"><X className="w-4 h-4 shrink-0 text-muted" /></button>}
          </label>
          {focused
            ? <button type="button" onClick={() => { setFocused(false); setText(f.q); }} className="w-fit min-h-11 shrink-0 px-2 text-sm font-semibold text-hijau">{t('Cancel')}</button>
            : <button type="button" aria-label={t('Filter and sort')} onClick={() => setSheet(true)} className={cx('relative w-11 h-11 shrink-0 rounded-full bg-hijau text-white flex items-center justify-center hover:bg-pekat', PRESS)}>
                <SlidersHorizontal className="w-5 h-5 shrink-0" />
                {active.length > 0 && <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emas text-ink ring-2 ring-kertas text-[11px] font-extrabold flex items-center justify-center num">{active.length}</span>}
              </button>}
        </form>
        {!focused && (
          <div ref={chips} className="w-full flex flex-row gap-2 py-1 overflow-x-auto" role="group" aria-label={t('Categories')}>
            <Chip on={!f.cat} onClick={() => pickCat(null)}>{t('All')}</Chip>
            {CATS.map(c => <Chip key={c.id} on={f.cat === c.id} onClick={() => pickCat(c.id)}>{t(c.name)}</Chip>)}
          </div>
        )}
      </div>

      {focused ? (
        <div className="w-full flex-1 flex flex-col gap-1 p-4">
          {text ? (
            sugg.length ? sugg.map(sg => (
              <button key={sg.kind + sg.value} onClick={() => sg.kind === 'cat' ? pickCat(sg.value as Filters['cat']) : sg.kind === 'vendor' ? nav('/vendor/' + sg.value) : (setText(sg.value), submit(sg.value))}
                className="w-full min-h-11 flex flex-row items-center gap-3 px-2 -mx-2 py-2.5 rounded-xl text-left hover:bg-sunk transition-colors">
                <span className="w-10 h-10 shrink-0 rounded-full bg-sunk text-hijau flex items-center justify-center">
                  {sg.kind === 'cat' ? <Tag className="w-5 h-5 shrink-0" /> : sg.kind === 'vendor' ? <Store className="w-5 h-5 shrink-0" /> : <MapPin className="w-5 h-5 shrink-0" />}
                </span>
                <span className="flex-1 min-w-0 flex flex-col">
                  <span className="w-full text-[15px] font-medium">{sg.label}</span>
                  <span className="w-full text-xs text-muted">{sg.sub}</span>
                </span>
              </button>
            )) : <EmptyState pose="binoculars" title={t('No matches')} body={t("Try another category or check your spelling. We understand both English and BM, e.g. 'photographer' or 'jurugambar'.")} />
          ) : (
            <>
              {s.recent.length > 0 && <p className="w-full text-xs font-semibold uppercase tracking-wider text-muted">{t('Recent searches')}</p>}
              {s.recent.map(r => (
                <button key={r} onClick={() => { setText(r); submit(r); }} className="w-full min-h-11 flex flex-row items-center gap-3 px-2 -mx-2 py-2.5 rounded-xl text-left hover:bg-sunk transition-colors">
                  <Clock className="w-5 h-5 shrink-0 text-muted" /><span className="flex-1 min-w-0 text-[15px]">{r}</span>
                </button>
              ))}
              <p className="w-full text-xs font-semibold uppercase tracking-wider text-muted">{t('Popular categories')}</p>
              <div className="w-full flex flex-row flex-wrap gap-2">
                {CATS.map(c => <Chip key={c.id} onClick={() => pickCat(c.id)}>{t(c.name)}</Chip>)}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="w-full flex-1 flex flex-col gap-4 p-4">
          {f.fromMajlis && ev && (
            <div className="w-full flex flex-row items-center gap-2 p-3 rounded-xl bg-sunk">
              <span className="flex-1 min-w-0 text-sm text-body"><b className="text-ink">{t('Matching your event:')}</b> {fmtDate(ev.date)} · {t('{n} guests', { n: ev.pax })} · {origin}</span>
              <button aria-label={t('Remove event filter')} onClick={() => go({ fromMajlis: false, free: false, pax: 0 })} className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:bg-line"><X className="w-4 h-4 shrink-0" /></button>
            </div>
          )}
          {active.length > 0 && (
            <div className="w-full flex flex-row flex-wrap gap-2">
              {active.map(a => (
                <Chip key={a.label} on onClick={() => { if ('q' in a.clear) setText(''); go(a.clear); }} aria-label={t('Remove filter {label}', { label: a.label })}>
                  {a.label}<X className="w-3.5 h-3.5 shrink-0" />
                </Chip>
              ))}
            </div>
          )}
          {!isError && <p className="w-full text-sm text-muted" aria-live="polite">
            <b className="text-ink num">{t(results.length === 1 ? '{n} vendor' : '{n} vendors', { n: results.length })}</b> {f.cat ? t(catById(f.cat).name) : t('all categories')} · {f.state ? (f.town ?? f.state) : t('within {km} km of {place}', { km: f.km, place: origin })} · {t('verified')}
          </p>}
          {isError ? (
            <EmptyState pose="head-scratch" title={t("Couldn't load vendors")} body={t('Connection lost. Check your internet and try again.')}
              action={<Button variant="secondary" onClick={() => swap(writeFilters(f))}><RotateCcw className="w-4 h-4 shrink-0" />{t('Try again')}</Button>} />
          ) : loading ? <Skeleton /> : results.length === 0 ? (
            <EmptyState pose="binoculars"
              title={f.state ? t('No vendors in {state}', { state: f.state }) : t('No vendors within {km} km', { km: f.km })}
              body={f.min > 0 || f.max < PRICE_MAX ? t('Try widening your budget range.') : t('Try expanding your search area.')}
              action={!f.state && nextKm ? <Button onClick={() => go({ km: nextKm })}>{t('Expand to {km} km', { km: nextKm })}</Button>
                : <Button variant="secondary" onClick={() => { setText(''); swap('/cari' + (f.cat ? '?cat=' + f.cat : '')); }}>{t('Clear all filters')}</Button>} />
          ) : results.map(v => <VendorCard key={v.id} v={v} />)}
        </div>
      )}

      <div className={cx('sticky bottom-0 z-20 w-full', s.compare.length && !focused && (!f.cat || vendorById(s.compare[0])?.cat === f.cat) ? 'flex' : 'hidden')}><CompareTray /></div>
      <FilterSheet open={sheet} f={f} onClose={() => setSheet(false)} onApply={d => { setSheet(false); go(d); }} />
    </div>
  );
}
