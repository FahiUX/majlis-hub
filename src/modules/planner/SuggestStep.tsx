import { useState } from 'react';
import { ArrowRight, CalendarX, Check, RotateCcw, SlidersHorizontal, Sparkles, Star, TriangleAlert, X } from 'lucide-react';
import { CATS, VENDORS, catById, fromPrice } from '../../data/mock';
import type { CategoryId, Package, Vendor } from '../../data/types';
import { useStore } from '../../store';
import { nav, swap, useRoute } from '../../router';
import { Button, Chip, Img, Sheet, cx, fmtDate, rm } from '../../components/ui';
import { CatArt } from './CatArt';
import { usePrefs } from '../../prefs';

export interface Draft {
  type: string; date: string; twoDays: boolean; day2: string; place: string; pax: number; budget: number;
  cats: CategoryId[]; weights: Record<string, number>; picks: Partial<Record<CategoryId, number>>;
}

/** budget split, suggestions and the greedy "budget fits N categories" check (spec C-3.0a) */
/** `no` = vendors that already declined this customer on the date (e.g. B-1051 "Penuh pada tarikh ini") */
export function suggest(d: Draft, no: number[] = []) {
  const wsum = d.cats.reduce((t, c) => t + d.weights[c], 0) || 1;
  const rows = d.cats.map(cat => {
    const pct = (d.weights[cat] / wsum) * 100;
    const slot = (d.budget * pct) / 100;
    const free = VENDORS.filter(v => v.cat === cat && !v.busy.includes(d.date) && !no.includes(v.id));
    const cands = free.filter(v => v.km <= 70 && fromPrice(v) <= slot).sort((a, b) => b.rating - a.rating || fromPrice(a) - fromPrice(b));
    // swap list: every other free vendor, the ones in budget + range first; others are labelled (spec: 3 alternatives, widen radius)
    const alts = [...cands, ...free.filter(v => !cands.includes(v)).sort((a, b) => fromPrice(a) - fromPrice(b))];
    const v = free.find(x => x.id === d.picks[cat]) ?? cands[0];
    const pkg = v ? bestPkg(v, slot) : undefined;
    return { cat, pct, slot, cands, alts, v, pkg };
  });
  const total = rows.reduce((t, r) => t + (r.pkg?.price ?? 0), 0);
  // cheapest available price per category, cheapest first, until the budget runs out
  const cheap = d.cats.map(cat => ({ cat, p: Math.min(...VENDORS.filter(v => v.cat === cat && !v.busy.includes(d.date)).map(fromPrice)) })).sort((a, b) => a.p - b.p);
  let left = d.budget; const fits: CategoryId[] = [];
  for (const c of cheap) if (c.p <= left) { left -= c.p; fits.push(c.cat); }
  // a category with nobody free on the date is a date problem, not a budget problem
  const full = d.cats.filter(cat => !VENDORS.some(v => v.cat === cat && v.km <= 70 && !v.busy.includes(d.date)));
  return { rows, total, fits, full, missing: rows.filter(r => !r.v && !full.includes(r.cat)).map(r => r.cat) };
}
const bestPkg = (v: Vendor, slot: number): Package => v.packages.filter(p => p.price <= slot).sort((a, b) => b.price - a.price)[0] ?? v.packages[0];

/** wizard draft key in sessionStorage (R15: one owner, imported everywhere) */
export const WIZ_KEY = 'weev.wizard.v1';

export function SuggestStep({ d, set, fresh }: { d: Draft; set: (p: Partial<Draft>) => void; fresh?: boolean }) {
  const { s, set: setS, toast } = useStore();
  const { t, demo: demoOn } = usePrefs();
  const cn = (c: CategoryId) => t(catById(c).name);
  const [swapCat, setSwapCat] = useState<CategoryId | null>(null);
  const [splitOpen, setSplitOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  // ?demo=loading|error states only when demo mode is on
  const demoQ = useRoute().q.get('demo');
  const demo = demoOn ? demoQ : null;
  const no = s.bookings.filter(b => b.status === 'declined' && b.date === d.date).map(b => b.vendorId);
  const { rows, total, fits, full, missing } = suggest(d, no);
  const over = total > d.budget;
  const swapRow = rows.find(r => r.cat === swapCat);

  const setPct = (cat: CategoryId, v: number) => {
    // keep the others' ratios; solve this category's weight so it lands on v%
    const others = d.cats.filter(c => c !== cat).reduce((t, c) => t + d.weights[c], 0);
    set({ weights: { ...d.weights, [cat]: others ? (v / (100 - v)) * others : 1 } });
  };
  const toggleCat = (c: CategoryId) => set({ cats: d.cats.includes(c) ? d.cats.filter(x => x !== c) : CATS.map(x => x.id).filter(x => x === c || d.cats.includes(x)) });

  // any change to the current majlis is listed and confirmed before saving (QA W4, PM audit)
  const day2 = d.twoDays && d.day2 ? d.day2 : undefined;
  const e = s.event;
  const changes = !e ? [] : ([
    ['Type', t(e.type), t(d.type)],
    ['Date', fmtDate(e.date), fmtDate(d.date)],
    ['Second day', e.date2 ? fmtDate(e.date2) : t('None'), day2 ? fmtDate(day2) : t('None')],
    ['Location', e.place, d.place],
    ['Guests', String(e.pax), String(d.pax)],
    ['Budget', rm(e.budget), rm(d.budget)],
  ] as const).filter(([, a, b]) => a !== b);
  // only a different event type is a new majlis; a new date/pax/budget updates the same one (keeps name + checklist) (QA N1)
  const replaces = !!e && (fresh || e.type !== d.type);
  const finish = () => {
    const shortlist: Partial<Record<CategoryId, number>> = {};
    rows.forEach(r => { if (r.v) shortlist[r.cat] = r.v.id; });
    setS(() => ({
      event: {
        name: replaces || !s.event ? t('My {type}', { type: t(d.type) }) : s.event.name, type: d.type, date: d.date, date2: day2, place: d.place, pax: d.pax, budget: d.budget,
        split: Object.fromEntries(rows.map(r => [r.cat, Math.round(r.pct)])), shortlist, cats: d.cats,
        custom: replaces ? [] : s.event?.custom,
      },
    }));
    sessionStorage.removeItem(WIZ_KEY);
    toast(t('Package saved to My Event'));
    swap('/majlis');
  };

  return (
    <section className="w-full flex flex-col gap-5">
      <h2 className="w-full font-display text-[28px] leading-[34px] font-extrabold">{t('Budget & recommended packages')}</h2>

      <div className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-surface shadow-card">
        <label htmlFor="bajet" className="w-full text-[13px] leading-4 font-semibold">{t('Total budget')}</label>
        <div className="w-full flex flex-row items-center gap-2 px-3.5 py-3 rounded-[10px] field-within">
          <span className="w-fit shrink-0 font-semibold text-muted">RM</span>
          <input id="bajet" type="number" inputMode="numeric" value={d.budget} onChange={e => set({ budget: Math.max(0, Number(e.target.value)) })} onBlur={() => set({ budget: Math.max(1000, d.budget || 1000) })} min={1000}
            className="flex-1 min-w-0 text-xl font-bold num outline-none" />
        </div>
        <input type="range" aria-label={t('Total budget slider')} min={1000} max={100000} step={500} value={d.budget} onChange={e => set({ budget: Number(e.target.value) })} className="w-full accent-hijau" />
        <div className="w-full flex flex-row flex-wrap gap-2">
          {CATS.map(c => <Chip key={c.id} on={d.cats.includes(c.id)} onClick={() => toggleCat(c.id)}>{d.cats.includes(c.id) && <Check className="w-4 h-4 shrink-0" />}{t(c.name)}</Chip>)}
        </div>
      </div>

      {full.length > 0 && (
        <div role="alert" className="w-full flex flex-row gap-3 p-4 rounded-2xl bg-amaran-50 text-amaran">
          <CalendarX className="w-5 h-5 shrink-0" />
          <div className="flex-1 min-w-0 flex flex-col gap-2 text-sm">
            <p className="w-full font-semibold">{t('All {cats} vendors are booked on {date}', { cats: full.map(cn).join(', '), date: fmtDate(d.date) })}</p>
            <p className="w-full text-body">{t('Not a budget issue: no vendors are available on this date within 70 km.')}</p>
            <Button variant="secondary" className="px-3!" onClick={() => swap('/majlis/baru?step=2')}>{t('Change date')}</Button>
          </div>
        </div>
      )}

      {missing.length > 0 && (
        <div role="alert" className="w-full flex flex-row gap-3 p-4 rounded-2xl bg-amaran-50 text-amaran">
          <TriangleAlert className="w-5 h-5 shrink-0" />
          <div className="flex-1 min-w-0 flex flex-col gap-1 text-sm">
            <p className="w-full font-semibold">{t('This budget covers {n} categories', { n: fits.length })}</p>
            <p className="w-full text-body">{t('No matches for {cats} within the budget for them.', { cats: missing.map(cn).join(', ') })}{fits.length > 0 && fits.length < d.cats.length && ' ' + t('Best fit: keep {cats}.', { cats: fits.map(cn).join(', ') })} {t('You can also adjust the split or increase your budget.')}</p>
            {fits.length > 0 && fits.length < d.cats.length && (
              <Button variant="secondary" className="px-3!" onClick={() => set({ cats: fits, weights: Object.fromEntries(CATS.map(c => [c.id, c.split])) })}>{t('Keep these {n} categories', { n: fits.length })}</Button>
            )}
          </div>
        </div>
      )}

      <div className="w-full flex flex-row items-center gap-2">
        <h3 className="flex-1 min-w-0 flex flex-row items-center gap-1.5 text-lg font-semibold"><Sparkles className="w-5 h-5 shrink-0 text-hijau" />{t('Recommended packages')}</h3>
        <Button variant="ghost" className="px-3!" onClick={() => setSplitOpen(true)}><SlidersHorizontal className="w-4 h-4 shrink-0" />{t('Adjust budget')}</Button>
      </div>

      {demo === 'loading' ? (
        <div className="w-full flex flex-col gap-3" aria-busy="true" aria-label={t('Loading recommendations')}>
          {[0, 1, 2].map(i => <div key={i} className="w-full h-[132px] shrink-0 rounded-2xl skeleton" />)}
        </div>
      ) : demo === 'error' ? (
        <div role="alert" className="w-full flex flex-col items-center gap-3 p-5 rounded-2xl bg-bahaya-50 text-center">
          <p className="w-full text-base font-semibold text-bahaya">{t('Failed to load recommendations')}</p>
          <p className="w-full text-sm text-body">{t('Check your internet connection and try again.')}</p>
          <Button variant="secondary" onClick={() => swap('/majlis/baru?step=4')}><RotateCcw className="w-4 h-4 shrink-0" />{t('Try again')}</Button>
        </div>
      ) : (
      <div className="w-full flex flex-col gap-3">
        {rows.map(r => (
          <article key={r.cat} className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-surface shadow-card">
            <div className="w-full flex flex-row items-center gap-3">
              <CatArt art={catById(r.cat).art} size={36} />
              <div className="flex-1 min-w-0 flex flex-col">
                <span className="w-full text-[15px] font-semibold">{cn(r.cat)}</span>
                <span className="w-full text-xs text-muted num">{t('Budget for this {amount} · {pct}%', { amount: rm(r.slot), pct: Math.round(r.pct) })}</span>
              </div>
              <button aria-label={t('Remove {cat}', { cat: cn(r.cat) })} onClick={() => { const before = d.cats; toggleCat(r.cat); toast(t('Removed {cat}', { cat: cn(r.cat) }), 'ok', { label: t('Undo'), run: () => set({ cats: before }) }); }} className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:bg-sunk"><X className="w-5 h-5 shrink-0" /></button>
            </div>
            {r.v && r.pkg ? (
              <div className="w-full flex flex-row items-center gap-3">
                <Img src={r.v.img} cat={r.cat} alt={r.v.name} className="w-16 h-16 shrink-0 rounded-xl" />
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="w-full text-sm font-semibold">{r.v.name}</span>
                  <span className="w-full flex flex-row items-center gap-1 text-xs text-muted"><Star aria-hidden className="w-3.5 h-3.5 shrink-0 fill-emas text-emas-teks" /><span className="w-fit text-ink font-semibold">{r.v.rating.toFixed(1)}</span>· {r.v.area}</span>
                  <span className="w-full text-sm">{r.pkg.name} · <b className="num">{rm(r.pkg.price)}</b></span>
                </div>
                <Button variant="secondary" className="px-3!" disabled={r.alts.length < 2} onClick={() => setSwapCat(r.cat)}>{r.alts.length < 2 ? t('No other options') : t('Swap')}</Button>
              </div>
            ) : (
              <p className="w-full text-sm text-amaran">{full.includes(r.cat) ? t('All booked on {date}. Change the date or remove this category.', { date: fmtDate(d.date) }) : t('No matches in this budget slot. Increase this category percentage or your budget.')}</p>
            )}
          </article>
        ))}
      </div>
      )}

      <div className="sticky bottom-0 w-full flex flex-col gap-3 p-4 rounded-2xl bg-surface shadow-card shadow-float">
        <div className="w-full flex flex-row items-center gap-2 text-sm">
          <span className="flex-1 min-w-0 font-semibold">{t('Total {amount}', { amount: rm(total) })}</span>
          <span className={cx('w-fit shrink-0 num', over ? 'text-amaran font-semibold' : 'text-muted')}>{over ? t('Over by {amount}', { amount: rm(total - d.budget) }) : t('{amount} left', { amount: rm(d.budget - total) })}</span>
        </div>
        <div className="w-full h-2 rounded-full bg-line overflow-hidden"><div className={cx('h-full rounded-full', over ? 'bg-amaran' : 'bg-hijau')} style={{ width: `${Math.min(100, (total / (d.budget || 1)) * 100)}%` }} /></div>
        <Button disabled={!d.cats.length || d.budget < 1000 || demo === 'loading' || demo === 'error'} onClick={() => (changes.length ? setConfirm(true) : finish())} className="w-full">{!d.cats.length ? t('Pick at least 1 category') : d.budget < 1000 ? t('Budget must be at least RM 1,000') : demo === 'loading' ? t('Loading…') : demo === 'error' ? t('Try again above') : t('Use this package')}</Button>
        <p className="w-full text-xs text-muted text-center">{t('Vendors are shortlisted, not booked yet. You can send booking requests later.')}</p>
      </div>

      <Sheet open={!!swapRow} onClose={() => setSwapCat(null)} title={swapRow ? t('{cat} options', { cat: cn(swapRow.cat) }) : ''}>
        {swapRow && <p className="w-full text-sm text-muted">{t('All available on your date. Budget for this: {amount}.', { amount: rm(swapRow.slot) })}</p>}
        {swapRow?.alts.filter(v => v.id !== swapRow.v?.id).slice(0, 3).map(v => (
          <button key={v.id} onClick={() => { set({ picks: { ...d.picks, [swapRow.cat]: v.id } }); setSwapCat(null); }}
            className="w-full flex flex-row items-center gap-3 p-3 rounded-2xl bg-surface shadow-card text-left hover:bg-sunk">
            <Img src={v.img} cat={v.cat} alt={v.name} className="w-14 h-14 shrink-0 rounded-xl" />
            <span className="flex-1 min-w-0 flex flex-col gap-0.5">
              <span className="w-full text-sm font-semibold">{v.name}</span>
              <span className="w-full flex flex-row items-center gap-1 text-xs text-muted"><Star aria-hidden className="w-3 h-3 shrink-0 fill-emas text-emas-teks" /><span className="w-fit text-ink font-semibold">{v.rating.toFixed(1)}</span>· {t('{n} reviews', { n: v.reviews })} · {v.km} km</span>
              <span className="w-full text-sm">{bestPkg(v, swapRow.slot).name} · <b className="num">{rm(bestPkg(v, swapRow.slot).price)}</b></span>
              {!swapRow.cands.includes(v) && <span className="w-full text-xs font-semibold text-amaran">{fromPrice(v) > swapRow.slot ? t('Over budget slot by {amount}', { amount: rm(fromPrice(v) - swapRow.slot) }) : t('Further away · {km} km', { km: v.km })}</span>}
            </span>
          </button>
        ))}
        {swapRow && <Button variant="secondary" block onClick={() => nav(`/cari?cat=${swapRow.cat}&max=${Math.round(swapRow.slot)}`)}>{t('Browse more {cat}', { cat: cn(swapRow.cat) })}</Button>}
      </Sheet>

      <Sheet open={confirm} onClose={() => setConfirm(false)} title={replaces ? t('Replace existing event?') : t('Update event?')}
        footer={<><Button variant="secondary" block onClick={() => setConfirm(false)}>{t('Cancel')}</Button><Button block onClick={() => { setConfirm(false); finish(); }}>{replaces ? t('Yes, replace') : t('Yes, save')}</Button></>}>
        {e && <p className="w-full text-sm text-body">{t('Changes to {name}:', { name: e.name })}</p>}
        <ul className="w-full flex flex-col gap-2">
          {changes.map(([label, a, b]) => (
            <li key={label} className="w-full flex flex-row items-center gap-2 text-sm">
              <span className="w-[88px] shrink-0 text-muted">{t(label)}</span>
              <span className="flex-1 min-w-0 flex flex-row flex-wrap items-center gap-1 num">{a}<ArrowRight aria-label={t('to')} className="w-3.5 h-3.5 shrink-0 text-muted" /><b>{b}</b></span>
            </li>
          ))}
        </ul>
        {replaces && <p className="w-full text-sm text-amaran">{t('Existing bookings remain, though their dates may differ from your new event.')}</p>}
      </Sheet>

      <Sheet open={splitOpen} onClose={() => setSplitOpen(false)} title={t('Adjust budget split')} footer={<Button block onClick={() => setSplitOpen(false)}>{t('Done')}</Button>}>
        <p className="w-full text-sm text-muted">{t('Drag to change the percentage. Other categories adjust automatically to keep the total at 100%.')}</p>
        {rows.map(r => (
          <div key={r.cat} className="w-full flex flex-col gap-1">
            <div className="w-full flex flex-row items-center gap-2 text-sm">
              <span className="flex-1 min-w-0 font-semibold">{cn(r.cat)}</span>
              <span className="w-fit shrink-0 num text-muted">{Math.round(r.pct)}% · {rm(r.slot)}</span>
            </div>
            <input type="range" min={1} max={90} value={Math.round(r.pct)} aria-label={t('{cat} percentage', { cat: cn(r.cat) })}
              onChange={e => setPct(r.cat, Number(e.target.value))} className="w-full accent-hijau" disabled={rows.length < 2} />
          </div>
        ))}
      </Sheet>
    </section>
  );
}
