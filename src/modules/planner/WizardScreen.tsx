import { useEffect, useState, type ReactNode } from 'react';
import { Briefcase, Cake, ChevronLeft, Heart, Minus, Plus, Sparkles, TriangleAlert, UtensilsCrossed, X } from 'lucide-react';
import { CATS } from '../../data/mock';
import { TODAY, addDays, useStore } from '../../store';
import { back, nav, swap, useRoute } from '../../router';
import { Button, Sheet, cx } from '../../components/ui';
import { SuggestStep, WIZ_KEY, type Draft } from './SuggestStep';
import type { MajlisEvent } from '../../data/types';
import { useT } from '../../prefs';

const TYPES = [
  { id: 'Wedding', Icon: Heart, hint: 'Solemnization, reception, banquet' },
  { id: 'Feast', Icon: UtensilsCrossed, hint: 'Thanksgiving, aqiqah, family gathering' },
  { id: 'Corporate', Icon: Briefcase, hint: 'Company dinner, product launch' },
  { id: 'Birthday', Icon: Cake, hint: 'Family and friends celebration' },
  { id: 'Other', Icon: Sparkles, hint: 'Any kind of celebration' },
];

const ALL = CATS.map(c => c.id);
// sensible starting categories per event type (a birthday doesn't need a pelamin or henna)
const CATS_FOR: Record<string, typeof ALL> = {
  Wedding: ALL,
  Feast: ['photo', 'decor', 'mc', 'kompang'],
  Corporate: ['photo', 'decor', 'mc', 'band'],
  Birthday: ['photo', 'decor', 'band', 'mc'],
  Other: ['photo', 'decor', 'mc'],
};
const EMPTY: Draft = {
  type: '', date: '', twoDays: false, day2: '', place: '', pax: 300,
  budget: 25000, cats: ALL, weights: Object.fromEntries(CATS.map(c => [c.id, c.split])), picks: {},
};
/** draft survives back, "Browse more" and reloads until saved or discarded */
const loadWiz = (): { d: Draft; fresh: boolean } | null => { try { return JSON.parse(sessionStorage.getItem(WIZ_KEY) ?? 'null'); } catch { return null; } };
const draftFrom = (e: MajlisEvent | null): Draft => !e ? EMPTY : {
  type: e.type, date: e.date, twoDays: !!e.date2, day2: e.date2 ?? '', place: e.place, pax: e.pax, budget: e.budget, cats: e.cats,
  weights: { ...EMPTY.weights, ...e.split }, picks: e.shortlist,
};

export default function WizardScreen() {
  const r = useRoute();
  const step = Math.min(4, Math.max(1, Number(r.q.get('step')) || 1));
  // forward pushes history so phone/browser back steps back inside the wizard (draft kept in state + sessionStorage)
  const go = (n: number) => nav('/majlis/baru?step=' + n);
  const { s } = useStore();
  const t = useT();
  const wantFresh = r.q.get('fresh') === '1';
  // edit the current majlis by default (PM audit: the wizard silently overwrote pax/budget); "Start fresh" / New event starts fresh
  const [d, setD] = useState<Draft>(() => loadWiz()?.d ?? (wantFresh ? EMPTY : draftFrom(s.event)));
  const [fresh, setFresh] = useState(() => loadWiz()?.fresh ?? wantFresh);
  const [quit, setQuit] = useState(false);
  const set = (p: Partial<Draft>) => setD(o => ({ ...o, ...p }));
  useEffect(() => { sessionStorage.setItem(WIZ_KEY, JSON.stringify({ d, fresh })); }, [d, fresh]);
  const dirty = JSON.stringify(d) !== JSON.stringify(fresh ? EMPTY : draftFrom(s.event));
  const discard = () => { sessionStorage.removeItem(WIZ_KEY); back('/majlis'); };
  // deep link past an unfinished step: send them to the first step that still needs an answer
  const firstGap = !d.type ? 1 : !d.date ? 2 : d.place.trim().length < 2 || d.pax < 10 ? 3 : 4;
  useEffect(() => { if (step > firstGap) swap('/majlis/baru?step=' + firstGap); }, [step, firstGap]);

  const dateErr = d.date && d.date <= TODAY ? t('This date has already passed. Choose a date after today.') : '';
  const day2Err = d.twoDays && d.day2 && d.day2 <= d.date ? t('The second day must be after the first day.') : '';
  const ok = step === 1 ? !!d.type : step === 2 ? !!d.date && !dateErr && !day2Err && (!d.twoDays || !!d.day2) : step === 3 ? d.place.trim().length > 1 && d.pax >= 10 : true;

  return (
    <div className="w-full flex-1 flex flex-col">
      <header className="sticky top-0 z-20 w-full flex flex-col gap-3 px-5 py-3 bg-kertas/95 backdrop-blur border-b border-line">
        <div className="w-full flex flex-row items-center justify-between">
          <div className="flex-1 min-w-0 flex flex-row items-center gap-1 -ml-2">
            <button aria-label={t('Back')} onClick={() => (step > 1 ? history.back() : dirty ? setQuit(true) : discard())} className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:bg-sunk">
              <ChevronLeft className="w-6 h-6 shrink-0" />
            </button>
            <h1 className="flex-1 min-w-0 text-[17px] leading-6 font-semibold truncate">{s.event && !fresh ? t('Edit event') : t('New event')}</h1>
          </div>
          <div className="w-fit flex flex-row items-center gap-2 -mr-2">
            <span className="text-xs font-semibold text-muted num whitespace-nowrap">{t('Step {step}/4', { step })}</span>
            <button aria-label={t('Close')} onClick={() => (dirty ? setQuit(true) : discard())} className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-muted hover:bg-sunk hover:text-ink">
              <X className="w-5 h-5 shrink-0" />
            </button>
          </div>
        </div>
        <div className="w-full flex flex-row gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4].map(n => <span key={n} className={cx('flex-1 min-w-0 h-1.5 rounded-full', n <= step ? 'bg-hijau' : 'bg-line')} />)}
        </div>
      </header>

      <div className="w-full flex-1 flex flex-col gap-5 p-5">
        {step === 1 && (
          <Q title={t('What event are you planning?')}>
            {s.event && !fresh && (
              <div className="w-full flex flex-row items-center gap-3 p-4 rounded-2xl bg-sunk">
                <span className="flex-1 min-w-0 text-sm text-body">{t("You're editing {name}. Your details are filled in.", { name: t(s.event.name) })}</span>
                <Button variant="ghost" className="px-3!" onClick={() => { setD(EMPTY); setFresh(true); }}>{t('Start fresh')}</Button>
              </div>
            )}
            <div role="radiogroup" aria-label={t('Event type')} className="w-full flex flex-col gap-3">
              {TYPES.map(({ id, Icon, hint }) => (
                <button key={id} role="radio" aria-checked={d.type === id} onClick={() => set({ type: id, ...(d.type !== id && (fresh || !s.event) ? { cats: CATS_FOR[id] ?? ALL } : {}) })}
                  className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-2xl text-left transition-colors', d.type === id ? 'border-2 border-hijau bg-pucuk-50' : 'border border-line bg-surface hover:border-line2')}>
                  <span className={cx('w-11 h-11 shrink-0 rounded-full flex items-center justify-center', d.type === id ? 'bg-pucuk-100 text-hijau' : 'bg-kertas text-muted')}><Icon className="w-5 h-5 shrink-0" /></span>
                  <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                    <span className="w-full text-[15px] font-semibold">{t(id)}</span>
                    <span className="w-full text-sm text-muted">{t(hint)}</span>
                  </span>
                </button>
              ))}
            </div>
          </Q>
        )}

        {step === 2 && (
          <Q title={t('When is the date?')}>
            <Field id="wz-date" label={t('Event date')} error={dateErr}>
              <input id="wz-date" type="date" min={addDays(TODAY, 1)} value={d.date} onChange={e => set({ date: e.target.value })} aria-invalid={!!dateErr} aria-describedby={dateErr ? 'wz-date-err' : undefined}
                className={cx('w-full px-3.5 py-3.5 leading-5 rounded-[10px] bg-surface text-[15px] field', dateErr ? '!border-bahaya' : '')} />
            </Field>
            <label className="w-full flex flex-row items-center gap-3 p-4 rounded-2xl bg-surface shadow-card">
              <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                <span className="w-full text-[15px] font-semibold">{t('2-day event')}</span>
                <span className="w-full text-sm text-muted">{t('e.g. solemnization on day 1, reception on day 2')}</span>
              </span>
              <input type="checkbox" className="w-5 h-5 shrink-0 accent-hijau" checked={d.twoDays} onChange={e => set({ twoDays: e.target.checked, day2: e.target.checked && d.date ? addDays(d.date, 1) : '' })} />
            </label>
            {d.twoDays && (
              <Field id="wz-day2" label={t('Second day date')} error={day2Err}>
                <input id="wz-day2" type="date" min={d.date || addDays(TODAY, 2)} value={d.day2} onChange={e => set({ day2: e.target.value })} aria-invalid={!!day2Err} aria-describedby={day2Err ? 'wz-day2-err' : undefined}
                  className="w-full px-3.5 py-3.5 leading-5 rounded-[10px] bg-surface text-[15px] field" />
              </Field>
            )}
          </Q>
        )}

        {step === 3 && (
          <Q title={t('Where is it, and how many guests?')}>
            <Field id="wz-place" label={t('Event location')}>
              <input id="wz-place" value={d.place} onChange={e => set({ place: e.target.value })} placeholder={t('e.g. Dewan Seri Kenanga, Shah Alam')}
                className="w-full px-3.5 py-3.5 leading-5 rounded-[10px] bg-surface text-[15px] field" />
            </Field>
            <Field id="wz-pax" label={t('Number of guests')}>
              <div className="w-full flex flex-row items-center gap-3">
                <button aria-label={t('50 fewer guests')} onClick={() => set({ pax: Math.max(10, d.pax - 50) })} className="w-12 h-12 shrink-0 rounded-full border border-line2 bg-surface flex items-center justify-center"><Minus className="w-5 h-5 shrink-0" /></button>
                <input id="wz-pax" type="number" inputMode="numeric" value={d.pax} onChange={e => set({ pax: Math.max(0, Number(e.target.value)) })} onBlur={() => set({ pax: Math.min(3000, Math.max(10, d.pax || 10)) })} min={10} max={3000} aria-describedby="wz-pax-hint"
                  className="flex-1 min-w-0 px-3.5 py-3 leading-5 rounded-[10px] bg-surface text-center text-xl font-bold num field" />
                <button aria-label={t('50 more guests')} onClick={() => set({ pax: Math.min(3000, d.pax + 50) })} className="w-12 h-12 shrink-0 rounded-full border border-line2 bg-surface flex items-center justify-center"><Plus className="w-5 h-5 shrink-0" /></button>
              </div>
            </Field>
          </Q>
        )}

        {step === 3 && <p id="wz-pax-hint" className="w-full -mt-3 text-xs text-muted">{t('Between 10 and 3,000 guests.')}</p>}
        {step === 4 && <SuggestStep d={d} set={set} fresh={fresh} />}
      </div>

      {step < 4 && (
        <div className="sticky bottom-0 w-full flex flex-row px-5 py-4 bg-surface border-t border-line shadow-float">
          <Button block disabled={!ok} onClick={() => go(step + 1)}>{ok ? t('Next') : step === 1 ? t('Pick an event type') : step === 2 ? t('Pick a valid date') : t('Add place and guests')}</Button>
        </div>
      )}
      <Sheet open={quit} onClose={() => setQuit(false)} title={t('Discard changes?')}
        footer={<><Button variant="secondary" block onClick={() => setQuit(false)}>{t('Keep editing')}</Button><Button variant="danger" block onClick={discard}>{t('Discard')}</Button></>}>
        <p className="w-full text-sm text-body">{t("What you've entered in this wizard won't be saved.")}</p>
      </Sheet>
    </div>
  );
}

function Q({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="w-full flex flex-col gap-4">
      <h2 className="w-full font-display text-[28px] leading-[34px] font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

/** label is tied to the input by `id`; the error is linked from the input via aria-describedby `<id>-err` */
export function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="w-full flex flex-col gap-2">
      <label htmlFor={id} className="w-full text-[13px] leading-4 font-semibold">{label}</label>
      {children}
      {error && <p id={id + '-err'} role="alert" className="w-full flex flex-row items-center gap-1.5 text-sm text-bahaya"><TriangleAlert className="w-4 h-4 shrink-0" />{error}</p>}
    </div>
  );
}
