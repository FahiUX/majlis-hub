import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronDown, Landmark, Plus, TriangleAlert } from 'lucide-react';
import { vendorById } from '../../data/mock';
import { TODAY, daysBetween, useStore } from '../../store';
import { nav } from '../../router';
import { Button, Divider, EmptyState, Pill, Sheet, TopBar, cx, fmtDate, plural, rm } from '../../components/ui';
import { plan } from './calc';

export default function TabungScreen() {
  const { s, set, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [amt, setAmt] = useState('');
  const [note, setNote] = useState('');
  const p = plan(s.bookings, s.tabung);

  if (!p.active.length) {
    return (
      <div className="w-full flex flex-col">
        <TopBar title="Tabung" fallback="/majlis" />
        <EmptyState pose="money-jar" title="No payments yet" body="Book a vendor to start saving. We will calculate how much to set aside each month."
          action={<Button onClick={() => nav('/cari')}>Browse vendors</Button>} />
      </div>
    );
  }

  const n = Number(amt);
  const err = amt === '' ? '' : !(n > 0) ? 'Enter an amount greater than RM 0.' : n > p.remaining ? `Amount exceeds the remaining balance to save (${rm(p.remaining)}).` : '';
  const save = () => {
    set(o => ({ tabung: [...o.tabung, { id: 't' + Date.now(), amount: n, note: note.trim() || 'Savings', at: TODAY }] }));
    toast(`${rm(n)} recorded in Tabung`);
    setOpen(false); setAmt(''); setNote('');
  };
  const paid = s.bookings.flatMap(b => b.payments.filter(x => x.paidAt).map(x => ({ id: b.id + x.label, at: x.paidAt!, amount: -x.amount, note: `${x.label} · ${vendorById(b.vendorId)?.name}` })));
  const timeline = [...s.tabung, ...paid].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="w-full flex flex-col">
      <TopBar title="Tabung" fallback="/majlis" />
      <div className="w-full flex flex-col gap-5 p-5">
        {p.overdue.length > 0 && (
          <div role="alert" className="w-full flex flex-row gap-3 p-4 rounded-2xl bg-bahaya-50 text-bahaya">
            <TriangleAlert className="w-5 h-5 shrink-0" />
            <div className="flex-1 min-w-0 flex flex-col gap-1 text-sm">
              <p className="w-full font-semibold">{p.overdue.length} overdue {p.overdue.length === 1 ? 'instalment' : 'instalments'}</p>
              <p className="w-full text-body">{p.overdue.map(d => `${d.label} ${d.vendorName} (${fmtDate(d.due)})`).join(', ')}. Pay the vendor directly, then record it. Your booking is still on.</p>
            </div>
            <Button className="shrink-0 self-center" onClick={() => nav('/tempahan/' + p.overdue[0].bookingId)}>Record payment</Button>
          </div>
        )}
        <section className="w-full flex flex-col gap-4 p-5 rounded-2xl bg-surface shadow-card">
          <div className="w-full flex flex-row items-center gap-2">
            <span className="flex-1 min-w-0 text-sm font-semibold text-hijau">Save every month</span>
            {p.remaining === 0 ? <Pill>Covered</Pill> : p.short > 0 ? <Pill tone="amaran"><TriangleAlert className="w-3.5 h-3.5 shrink-0" />Short by {rm(p.short)}</Pill> : <Pill>On track</Pill>}
          </div>
          <p className="w-full font-display text-[48px] leading-[52px] font-extrabold num">{rm(p.monthly)}<span className="text-lg font-sans font-semibold text-muted">/month</span></p>
          <p className="w-full text-sm text-body">For {p.dues.length} unpaid {p.dues.length === 1 ? 'instalment' : 'instalments'} ({rm(p.owed)}) over {p.months} {p.months === 1 ? 'month' : 'months'}.</p>
          <div className="w-full flex flex-row items-stretch gap-3">
            {p.spentFromTabung > 0 && <div className="flex-1 min-w-0 flex flex-col gap-0.5 p-3 rounded-xl bg-sunk">
              <span className="w-full text-xs text-muted">Total saved</span>
              <span className="w-full text-base font-semibold num">{rm(p.total)}</span>
            </div>}
            <div className="flex-1 min-w-0 flex flex-col gap-0.5 p-3 rounded-xl bg-sunk">
              <span className="w-full text-xs text-muted">Saved so far (in your bank)</span>
              <span className="w-full text-base font-semibold num text-hijau">{rm(p.saved)}</span>
              {p.spentFromTabung > 0 && <span className="w-full text-xs text-muted num">−{rm(p.spentFromTabung)} already paid</span>}
            </div>
          </div>
          <div className="w-full h-2 rounded-full bg-sunk overflow-hidden" role="progressbar" aria-label="Savings progress" aria-valuenow={Math.round((p.saved / p.owed) * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-hijau" style={{ width: `${Math.min(100, (p.saved / p.owed) * 100)}%` }} />
          </div>
          <Button onClick={() => setOpen(true)} className="w-full"><Plus className="w-4 h-4 shrink-0" />I&apos;ve saved</Button>
          <p className="w-full flex flex-row items-center gap-2 text-xs text-body"><Landmark className="w-4 h-4 shrink-0 text-hijau" /><span className="flex-1 min-w-0">Tabung is a savings tracker. The money stays in your own bank account; you log what you've put aside and WEEV reminds you.</span></p>
        </section>

        <details className="w-full flex flex-col gap-2 p-4 rounded-2xl bg-surface shadow-card group">
          <summary className="w-full flex flex-row items-center gap-2 text-sm font-semibold cursor-pointer list-none">
            <span className="flex-1 min-w-0">How it&apos;s calculated</span><ChevronDown className="w-4 h-4 shrink-0 group-open:rotate-180" />
          </summary>
          <p className="w-full text-sm text-body">Remaining to save = unpaid instalments ({rm(p.owed)}) minus Tabung balance ({rm(p.saved)}) = {rm(p.remaining)}. Tabung balance = total saved ({rm(p.total)}) minus instalments paid since you started saving ({rm(p.spentFromTabung)}). Divided by {p.months} {p.months === 1 ? 'month' : 'months'} until the final due date, rounded up to the nearest RM 10.</p>
        </details>

        <section className="w-full flex flex-col gap-3">
          <h2 className="w-full text-xl font-semibold">Upcoming payments</h2>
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
                      <span className="w-full text-sm text-muted">{d.label} · {fmtDate(d.due)}</span>
                      {left < 0 ? <Pill tone="amaran"><TriangleAlert className="w-3.5 h-3.5 shrink-0" />{plural(-left, 'day')} overdue</Pill> : left <= 30 && <Pill tone="amaran">In {plural(left, 'day')}</Pill>}
                      <span className="w-full text-sm num"><b>{rm(d.amount)}</b> <span className="text-muted">· {Math.round(pct * 100)}% saved</span></span>
                    </div>
                    <Button variant={left < 0 ? 'primary' : 'secondary'} className="px-3!" aria-label={`Record ${d.label} paid to ${d.vendorName}`} onClick={() => nav('/tempahan/' + d.bookingId)}>{left < 0 ? 'Record payment' : 'Record'}</Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="w-full flex flex-col gap-3">
          <h2 className="w-full text-xl font-semibold">History</h2>
          <div className="w-full flex flex-col rounded-2xl bg-surface shadow-card overflow-hidden">
            {timeline.map((t, i) => (
              <div key={t.id} className="w-full flex flex-col">
                {i > 0 && <Divider />}
                <div className="w-full flex flex-row items-center gap-3 p-4">
                  <span className={cx('w-9 h-9 shrink-0 rounded-full flex items-center justify-center', t.amount > 0 ? 'bg-emas-50 text-emas-teks' : 'bg-sunk text-ink')}>
                    {t.amount > 0 ? <ArrowDownLeft className="w-4 h-4 shrink-0" /> : <ArrowUpRight className="w-4 h-4 shrink-0" />}
                  </span>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <span className="w-full text-sm font-semibold">{t.amount > 0 ? t.note : 'Paid to vendor'}</span>
                    <span className="w-full text-xs text-muted">{t.amount > 0 ? 'Savings' : t.note} · {fmtDate(t.at)}</span>
                  </div>
                  <span className={cx('w-fit shrink-0 text-sm font-bold num', t.amount > 0 ? 'text-hijau' : 'text-ink')}>{t.amount > 0 ? '+' : '−'}{rm(Math.abs(t.amount))}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Log savings" footer={<Button block disabled={!amt || !!err} onClick={save}>{!amt ? 'Enter an amount' : err ? 'Fix the amount' : 'Save record'}</Button>}>
        <div className="w-full flex flex-col gap-2">
          <label htmlFor="tb-amt" className="w-full text-[13px] leading-4 font-semibold">Amount</label>
          <div className={cx('w-full flex flex-row items-center gap-2 px-3.5 py-3 rounded-[10px] field-within', err ? '!border-bahaya' : '')}>
            <span className="w-fit shrink-0 font-semibold text-muted">RM</span>
            <input id="tb-amt" type="number" inputMode="numeric" value={amt} onChange={e => setAmt(e.target.value)} aria-invalid={!!err} className="flex-1 min-w-0 text-xl font-bold num outline-none" placeholder="0" />
          </div>
          {err ? <p role="alert" className="w-full text-sm text-bahaya">{err}</p> : <p className="w-full text-xs text-muted">Remaining to save: {rm(p.remaining)}</p>}
        </div>
        <div className="w-full flex flex-col gap-2">
          <label htmlFor="tb-note" className="w-full text-[13px] leading-4 font-semibold">Note (optional)</label>
          <input id="tb-note" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. November salary" className="w-full px-3.5 py-3.5 leading-5 rounded-[10px] bg-surface text-[15px] field" />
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
