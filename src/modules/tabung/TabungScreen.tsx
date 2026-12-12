import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronDown, Landmark, Plus, TriangleAlert } from 'lucide-react';
import { vendorById } from '../../data/mock';
import { TODAY, daysBetween, useStore } from '../../store';
import { nav } from '../../router';
import { Button, Divider, EmptyState, Pill, Sheet, TopBar, cx, fmtDate, plural, rm } from '../../components/ui';
import { plan } from './calc';
import { useT } from '../../prefs';

export default function TabungScreen() {
  const { s, set, toast } = useStore();
  const t = useT();
  const days = (n: number) => plural(n, t('day'), t('days'));
  const [open, setOpen] = useState(false);
  const [amt, setAmt] = useState('');
  const [note, setNote] = useState('');
  const p = plan(s.bookings, s.tabung);

  if (!p.active.length) {
    return (
      <div className="w-full flex flex-col">
        <TopBar title="Tabung" fallback="/majlis" />
        <EmptyState pose="money-jar" title={t('No payments yet')} body={t('Book a vendor to start saving. We will calculate how much to set aside each month.')}
          action={<Button onClick={() => nav('/cari')}>{t('Browse vendors')}</Button>} />
      </div>
    );
  }

  const n = Number(amt);
  const err = amt === '' ? '' : !(n > 0) ? t('Enter an amount greater than RM 0.') : n > p.remaining ? t('Amount exceeds the remaining balance to save ({amount}).', { amount: rm(p.remaining) }) : '';
  const save = () => {
    set(o => ({ tabung: [...o.tabung, { id: 't' + Date.now(), amount: n, note: note.trim() || 'Savings', at: TODAY }] }));
    toast(t('{amount} recorded in Tabung', { amount: rm(n) }));
    setOpen(false); setAmt(''); setNote('');
  };
  const paid = s.bookings.flatMap(b => b.payments.filter(x => x.paidAt).map(x => ({ id: b.id + x.label, at: x.paidAt!, amount: -x.amount, note: `${t(x.label)} · ${vendorById(b.vendorId)?.name}` })));
  const timeline = [...s.tabung, ...paid].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="w-full flex flex-col">
      <TopBar title="Tabung" fallback="/majlis" />
      <div className="w-full flex flex-col gap-5 p-5">
        {p.overdue.length > 0 && (
          <div role="alert" className="w-full flex flex-row gap-3 p-4 rounded-2xl bg-bahaya-50 text-bahaya">
            <TriangleAlert className="w-5 h-5 shrink-0" />
            <div className="flex-1 min-w-0 flex flex-col gap-1 text-sm">
              <p className="w-full font-semibold">{t(p.overdue.length === 1 ? '{n} overdue instalment' : '{n} overdue instalments', { n: p.overdue.length })}</p>
              <p className="w-full text-body">{t('{list}. Pay the vendor directly, then record it. Your booking is still on.', { list: p.overdue.map(d => `${t(d.label)} ${d.vendorName} (${fmtDate(d.due)})`).join(', ') })}</p>
            </div>
            <Button className="shrink-0 self-center" onClick={() => nav('/tempahan/' + p.overdue[0].bookingId)}>{t('Record payment')}</Button>
          </div>
        )}
        <section className="w-full flex flex-col gap-4 p-5 rounded-2xl bg-surface shadow-card">
          <div className="w-full flex flex-row items-center gap-2">
            <span className="flex-1 min-w-0 text-sm font-semibold text-hijau">{t('Save every month')}</span>
            {p.remaining === 0 ? <Pill>{t('Covered')}</Pill> : p.short > 0 ? <Pill tone="amaran"><TriangleAlert className="w-3.5 h-3.5 shrink-0" />{t('Short by {amount}', { amount: rm(p.short) })}</Pill> : <Pill>{t('On track')}</Pill>}
          </div>
          <p className="w-full font-display text-[48px] leading-[52px] font-extrabold num">{rm(p.monthly)}<span className="text-lg font-sans font-semibold text-muted">{t('/month')}</span></p>
          <p className="w-full text-sm text-body">{t('For {dues} ({owed}) over {months}.', { dues: t(p.dues.length === 1 ? '{n} unpaid instalment' : '{n} unpaid instalments', { n: p.dues.length }), owed: rm(p.owed), months: t(p.months === 1 ? '{n} month' : '{n} months', { n: p.months }) })}</p>
          <div className="w-full flex flex-row items-stretch gap-3">
            {p.spentFromTabung > 0 && <div className="flex-1 min-w-0 flex flex-col gap-0.5 p-3 rounded-xl bg-sunk">
              <span className="w-full text-xs text-muted">{t('Total saved')}</span>
              <span className="w-full text-base font-semibold num">{rm(p.total)}</span>
            </div>}
            <div className="flex-1 min-w-0 flex flex-col gap-0.5 p-3 rounded-xl bg-sunk">
              <span className="w-full text-xs text-muted">{t('Saved so far (in your bank)')}</span>
              <span className="w-full text-base font-semibold num text-hijau">{rm(p.saved)}</span>
              {p.spentFromTabung > 0 && <span className="w-full text-xs text-muted num">{t('−{amount} already paid', { amount: rm(p.spentFromTabung) })}</span>}
            </div>
          </div>
          <div className="w-full h-2 rounded-full bg-sunk overflow-hidden" role="progressbar" aria-label={t('Savings progress')} aria-valuenow={Math.round((p.saved / p.owed) * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-hijau" style={{ width: `${Math.min(100, (p.saved / p.owed) * 100)}%` }} />
          </div>
          <Button onClick={() => setOpen(true)} className="w-full"><Plus className="w-4 h-4 shrink-0" />{t("I've saved")}</Button>
          <p className="w-full flex flex-row items-center gap-2 text-xs text-body"><Landmark className="w-4 h-4 shrink-0 text-hijau" /><span className="flex-1 min-w-0">{t("Tabung is a savings tracker. The money stays in your own bank account; you log what you've put aside and WEEV reminds you.")}</span></p>
        </section>

        <details className="w-full flex flex-col gap-2 p-4 rounded-2xl bg-surface shadow-card group">
          <summary className="w-full flex flex-row items-center gap-2 text-sm font-semibold cursor-pointer list-none">
            <span className="flex-1 min-w-0">{t("How it's calculated")}</span><ChevronDown className="w-4 h-4 shrink-0 group-open:rotate-180" />
          </summary>
          <p className="w-full text-sm text-body">{t('Remaining to save = unpaid instalments ({owed}) minus Tabung balance ({saved}) = {remaining}. Tabung balance = total saved ({total}) minus instalments paid since you started saving ({spent}). Divided by {months} until the final due date, rounded up to the nearest RM 10.', { owed: rm(p.owed), saved: rm(p.saved), remaining: rm(p.remaining), total: rm(p.total), spent: rm(p.spentFromTabung), months: t(p.months === 1 ? '{n} month' : '{n} months', { n: p.months }) })}</p>
        </details>

        <section className="w-full flex flex-col gap-3">
          <h2 className="w-full text-xl font-semibold">{t('Upcoming payments')}</h2>
          <div className="w-full flex flex-col rounded-2xl bg-surface shadow-card overflow-hidden">
            {p.dues.map((d, i) => {
              const pct = d.covered / d.amount;
              const left = daysBetween(TODAY, d.due);
              return (
                <div key={d.bookingId + d.label} className="w-full flex flex-col">
                  {i > 0 && <Divider />}
                  <div className="w-full flex flex-row items-center gap-3 p-4">
                    <Ring pct={pct} />
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className="w-full text-[15px] font-semibold">{d.vendorName}</span>
                      <span className="w-full text-sm text-muted">{t(d.label)} · {fmtDate(d.due)}</span>
                      {left < 0 ? <Pill tone="amaran"><TriangleAlert className="w-3.5 h-3.5 shrink-0" />{t('{days} overdue', { days: days(-left) })}</Pill> : left <= 30 && <Pill tone="amaran">{t('In {days}', { days: days(left) })}</Pill>}
                      <span className="w-full text-sm num"><b>{rm(d.amount)}</b> <span className="text-muted">· {t('{pct}% saved', { pct: Math.round(pct * 100) })}</span></span>
                    </div>
                    <Button variant={left < 0 ? 'primary' : 'secondary'} className="px-3!" aria-label={t('Record {label} paid to {vendor}', { label: t(d.label), vendor: d.vendorName })} onClick={() => nav('/tempahan/' + d.bookingId)}>{left < 0 ? t('Record payment') : t('Record')}</Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="w-full flex flex-col gap-3">
          <h2 className="w-full text-xl font-semibold">{t('History')}</h2>
          <div className="w-full flex flex-col rounded-2xl bg-surface shadow-card overflow-hidden">
            {timeline.map((e, i) => (
              <div key={e.id} className="w-full flex flex-col">
                {i > 0 && <Divider />}
                <div className="w-full flex flex-row items-center gap-3 p-4">
                  <span className={cx('w-9 h-9 shrink-0 rounded-full flex items-center justify-center', e.amount > 0 ? 'bg-emas-50 text-emas-teks' : 'bg-sunk text-ink')}>
                    {e.amount > 0 ? <ArrowDownLeft className="w-4 h-4 shrink-0" /> : <ArrowUpRight className="w-4 h-4 shrink-0" />}
                  </span>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <span className="w-full text-sm font-semibold">{e.amount > 0 ? t(e.note) : t('Paid to vendor')}</span>
                    <span className="w-full text-xs text-muted">{e.amount > 0 ? t('Savings') : e.note} · {fmtDate(e.at)}</span>
                  </div>
                  <span className={cx('w-fit shrink-0 text-sm font-bold num', e.amount > 0 ? 'text-hijau' : 'text-ink')}>{e.amount > 0 ? '+' : '−'}{rm(Math.abs(e.amount))}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title={t('Log savings')} footer={<Button block disabled={!amt || !!err} onClick={save}>{!amt ? t('Enter an amount') : err ? t('Fix the amount') : t('Save record')}</Button>}>
        <div className="w-full flex flex-col gap-2">
          <label htmlFor="tb-amt" className="w-full text-[13px] leading-4 font-semibold">{t('Amount')}</label>
          <div className={cx('w-full flex flex-row items-center gap-2 px-3.5 py-3 rounded-[10px] field-within', err ? '!border-bahaya' : '')}>
            <span className="w-fit shrink-0 font-semibold text-muted">RM</span>
            <input id="tb-amt" type="number" inputMode="numeric" value={amt} onChange={e => setAmt(e.target.value)} aria-invalid={!!err} className="flex-1 min-w-0 text-xl font-bold num outline-none" placeholder="0" />
          </div>
          {err ? <p role="alert" className="w-full text-sm text-bahaya">{err}</p> : <p className="w-full text-xs text-muted">{t('Remaining to save: {amount}', { amount: rm(p.remaining) })}</p>}
        </div>
        <div className="w-full flex flex-col gap-2">
          <label htmlFor="tb-note" className="w-full text-[13px] leading-4 font-semibold">{t('Note (optional)')}</label>
          <input id="tb-note" value={note} onChange={e => setNote(e.target.value)} placeholder={t('e.g. November salary')} className="w-full px-3.5 py-3.5 leading-5 rounded-[10px] bg-surface text-[15px] field" />
        </div>
      </Sheet>
    </div>
  );
}

/** progress ring: SVG circles only, label stays in HTML */
function Ring({ pct }: { pct: number }) {
  const c = 2 * Math.PI * 18;
  return (
    <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="22" cy="22" r="18" fill="none" stroke="var(--color-pucuk-100)" strokeWidth="5" />
      <circle cx="22" cy="22" r="18" fill="none" stroke="var(--color-hijau)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} />
    </svg>
  );
}
