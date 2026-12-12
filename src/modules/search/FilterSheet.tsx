import { useState } from 'react';
import { CalendarCheck, Loader2, LocateFixed, Minus, Plus, Star } from 'lucide-react';
import { TOWNS, kmFrom } from '../../data/mock';
import { Button, Chip, Divider, Sheet, cx, fmtDate, rm } from '../../components/ui';
import { useStore } from '../../store';
import { useT } from '../../prefs';
import { HALAL_CATS, PRICE_MAX, PRICE_STEP, STATES, histogram, originOf, search, townsIn, type Filters } from './searchLogic';

const THUMB = 'absolute inset-0 w-full h-11 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-7 [&::-webkit-slider-thumb]:h-7 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-surface [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-hijau [&::-webkit-slider-thumb]:shadow-float [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-7 [&::-moz-range-thumb]:h-7 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-surface [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-hijau';

/** two-handle budget slider: two native range inputs on one track, snapping to RM 100 */
export function BudgetSlider({ min, max, cat, onChange }: { min: number; max: number; cat: Filters['cat']; onChange: (min: number, max: number) => void }) {
  const t = useT();
  const bars = histogram(cat);
  const top = Math.max(1, ...bars.map(b => b.count));
  const pct = (n: number) => (n / PRICE_MAX) * 100;
  return (
    <div className="w-full flex flex-col gap-3">
      <div className="w-full flex flex-row items-center gap-2">
        <span className="flex-1 min-w-0 text-sm text-muted">{t('Budget (starting price)')}</span>
        <span className="w-fit shrink-0 text-[15px] font-bold num">{rm(min)} – {max >= PRICE_MAX ? rm(PRICE_MAX) + '+' : rm(max)}</span>
      </div>
      <div className="w-full flex flex-row items-end gap-1 h-12" aria-hidden="true">
        {bars.map(b => (
          <span key={b.from} className={cx('flex-1 min-w-0 rounded-full', b.to > min && b.from < max ? 'bg-hijau/70' : 'bg-line')} style={{ height: `${Math.max(6, (b.count / top) * 48)}px` }} />
        ))}
      </div>
      <div className="relative w-full h-11 shrink-0">
        <span className="absolute left-0 right-0 top-[20px] h-1 rounded-full bg-line" />
        <span className="absolute top-[20px] h-1 rounded-full bg-hijau" style={{ left: pct(min) + '%', right: 100 - pct(max) + '%' }} />
        <input type="range" aria-label={t('Minimum budget')} min={0} max={PRICE_MAX} step={PRICE_STEP} value={min} className={THUMB}
          onChange={e => onChange(Math.min(Number(e.target.value), max - PRICE_STEP), max)} />
        <input type="range" aria-label={t('Maximum budget')} min={0} max={PRICE_MAX} step={PRICE_STEP} value={max} className={THUMB}
          onChange={e => onChange(min, Math.max(Number(e.target.value), min + PRICE_STEP))} />
      </div>
      <div className="w-full flex flex-row items-center justify-between text-xs text-muted num">
        <span className="w-fit">RM 0</span><span className="w-fit">{rm(PRICE_MAX)}+</span>
      </div>
    </div>
  );
}

export default function FilterSheet({ open, f, onClose, onApply }: { open: boolean; f: Filters; onClose: () => void; onApply: (f: Filters) => void }) {
  const t = useT();
  const [d, setD] = useState(f);
  const ev = useStore().s.event;
  const ctx = { place: ev?.place, date: ev?.date };
  const [mode, setMode] = useState<'radius' | 'state'>(f.state ? 'state' : 'radius');
  // re-seed the draft each time the sheet opens
  const [lastOpen, setLastOpen] = useState(open);
  if (open !== lastOpen) { setLastOpen(open); if (open) { setD(f); setMode(f.state ? 'state' : 'radius'); } }
  const [gps, setGps] = useState<'idle' | 'busy' | 'denied'>('idle');
  // C-1.1: measure from the phone's location (nearest known town); denied/unavailable falls back to State -> District
  const useGps = () => {
    if (!navigator.geolocation) { setGps('denied'); setMode('state'); setD({ ...d, state: d.state ?? STATES[0], town: null }); return; }
    setGps('busy');
    navigator.geolocation.getCurrentPosition(
      p => { const at = { lat: p.coords.latitude, lng: p.coords.longitude }; setGps('idle'); setD({ ...d, state: null, town: TOWNS.reduce((a, b) => (kmFrom(at, b) < kmFrom(at, a) ? b : a)) }); },
      () => { setGps('denied'); setMode('state'); setD({ ...d, state: d.state ?? STATES[0], town: null }); },
      { timeout: 8000 },
    );
  };
  const count = search(d, ctx).length;
  const halalOk = !d.cat || HALAL_CATS.includes(d.cat);
  return (
    <Sheet open={open} onClose={onClose} title={t('Filter & sort')}
      footer={<>
        <Button variant="secondary" onClick={() => setD({ ...d, km: 70, state: null, town: null, min: 0, max: PRICE_MAX, sort: 'near', r4: false, verified: true, free: false, pax: 0, halal: false, fromMajlis: false })}>{t('Reset')}</Button>
        <Button block onClick={() => onApply(d)} disabled={count === 0}>{count === 0 ? t('No matches') : t(count === 1 ? 'Show {n} vendor' : 'Show {n} vendors', { n: count })}</Button>
      </>}>
      <BudgetSlider min={d.min} max={d.max} cat={d.cat} onChange={(min, max) => setD({ ...d, min, max })} />
      <Divider />
      <div className="w-full flex flex-col gap-3">
        <div className="w-full flex flex-row items-center gap-2">
          <span className="flex-1 min-w-0 text-sm font-semibold">{t('Location')}</span>
          <div className="w-fit shrink-0 flex flex-row p-0.5 rounded-full bg-sunk" role="group" aria-label={t('Location mode')}>
            {(['radius', 'state'] as const).map(m => (
              <button key={m} aria-pressed={mode === m} onClick={() => { setMode(m); setD({ ...d, state: m === 'radius' ? null : d.state ?? STATES[0], town: null }); }}
                className={cx('relative px-3 py-1.5 rounded-full text-xs font-bold before:absolute before:-inset-y-2 before:inset-x-0', mode === m ? 'bg-surface text-ink shadow-float' : 'text-muted')}>{m === 'radius' ? t('Distance') : t('By state')}</button>
            ))}
          </div>
        </div>
        {mode === 'radius' ? (
          <div className="w-full flex flex-col gap-1">
            <div className="w-full flex flex-row items-center gap-2">
              <span className="flex-1 min-w-0 text-sm text-muted">{t('Maximum distance')}</span>
              <span className="w-fit shrink-0 text-[15px] font-bold num">{d.km} km</span>
            </div>
            <input type="range" aria-label={t('Maximum distance in km')} min={10} max={150} step={5} value={d.km}
              onChange={e => setD({ ...d, km: Number(e.target.value) })} className="w-full h-11 accent-hijau" />
            <Button variant="secondary" onClick={useGps} disabled={gps === 'busy'} aria-busy={gps === 'busy'}>
              {gps === 'busy' ? <Loader2 className="w-4 h-4 shrink-0 animate-spin" /> : <LocateFixed className="w-4 h-4 shrink-0" />}{gps === 'busy' ? t('Finding location…') : t('Use current location')}
            </Button>
          </div>
        ) : (
          <div className="w-full flex flex-col gap-3">
            {gps === 'denied' && <p role="alert" className="w-full text-sm text-amaran">{t('Unable to access location. Choose your state and district.')}</p>}
            <div className="w-full flex flex-row flex-wrap gap-2">
              {STATES.map(st => <Chip key={st} on={d.state === st} onClick={() => setD({ ...d, state: st, town: null })}>{st}</Chip>)}
            </div>
            {d.state && (
              <label className="w-full flex flex-col gap-1.5">
                <span className="w-full text-[13px] font-semibold">{t('District / town')}</span>
                <select value={d.town ?? ''} onChange={e => setD({ ...d, town: e.target.value || null })}
                  className="w-full px-3.5 py-3.5 leading-5 rounded-[10px] bg-surface text-[15px] field">
                  <option value="">{t('All in {state}', { state: d.state })}</option>
                  {townsIn(d.state).map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
            )}
          </div>
        )}
        <p className="w-full text-xs text-muted">{mode === 'radius'
          ? t(d.town ? 'Distance measured from {place} (your current location).' : ev ? 'Distance measured from {place} (your event location).' : 'Distance measured from {place}.', { place: originOf(d, ev?.place) })
          : d.town ? t('Vendors based in {town}; distance from {town}.', { town: d.town }) : t('Vendors based in this state.')}</p>
      </div>
      <Divider />
      <div className="w-full flex flex-col gap-3">
        <span className="w-full text-sm font-semibold">{t('Your event')}</span>
        <div className="w-full flex flex-row flex-wrap gap-2">
          <Chip on={d.free} disabled={!ev} onClick={() => setD({ ...d, free: !d.free })} className="disabled:text-muted disabled:bg-kertas disabled:cursor-not-allowed">
            <CalendarCheck className="w-3.5 h-3.5 shrink-0" />{ev ? t('Free on {date}', { date: fmtDate(ev.date) }) : t('Free on event date')}
          </Chip>
          <Chip on={d.halal} disabled={!halalOk} onClick={() => setD({ ...d, halal: !d.halal })} className="disabled:text-muted disabled:bg-kertas disabled:cursor-not-allowed">{t('Halal')}</Chip>
        </div>
        {!halalOk && <p className="w-full text-xs text-muted">{t('Halal: not applicable for this category.')}</p>}
        <div className="w-full flex flex-row items-center gap-3">
          <span className="flex-1 min-w-0 flex flex-col">
            <span className="w-full text-sm">{t('Guest count')}</span>
            <span className="w-full text-xs text-muted">{d.pax ? t('Vendors that can handle {n} guests', { n: d.pax }) : t('Not filtered')}</span>
          </span>
          <button aria-label={t('Decrease guests')} disabled={!d.pax} onClick={() => setD({ ...d, pax: Math.max(0, d.pax - 100) })}
            className="w-11 h-11 shrink-0 rounded-full border border-line2 bg-surface flex items-center justify-center disabled:opacity-40"><Minus className="w-4 h-4 shrink-0" /></button>
          <span className="w-12 shrink-0 text-center text-[15px] font-bold num">{d.pax || '–'}</span>
          <button aria-label={t('Increase guests')} onClick={() => setD({ ...d, pax: d.pax ? d.pax + 100 : ev?.pax ?? 300 })}
            className="w-11 h-11 shrink-0 rounded-full border border-line2 bg-surface flex items-center justify-center"><Plus className="w-4 h-4 shrink-0" /></button>
        </div>
      </div>
      <Divider />
      <div className="w-full flex flex-col gap-3">
        <span className="w-full text-sm font-semibold">{t('Sort by')}</span>
        <div className="w-full flex flex-row flex-wrap gap-2">
          {([['near', 'Nearest'], ['top', 'Top rated'], ['price', 'Price low to high']] as const).map(([k, l]) => (
            <Chip key={k} on={d.sort === k} onClick={() => setD({ ...d, sort: k })}>{t(l)}</Chip>
          ))}
        </div>
      </div>
      <Divider />
      <div className="w-full flex flex-row flex-wrap gap-2">
        <Chip on={d.r4} onClick={() => setD({ ...d, r4: !d.r4 })}><Star className="w-3.5 h-3.5 shrink-0 fill-current" />{t('4 & above')}</Chip>
        <Chip on={d.verified} onClick={() => setD({ ...d, verified: !d.verified })}>{t('Verified only')}</Chip>
      </div>
      <p className="w-full text-xs text-muted">{t('All vendors on WEEV are verified before being listed.')}</p>
    </Sheet>
  );
}
