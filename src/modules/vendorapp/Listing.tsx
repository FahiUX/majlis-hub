import { useState } from 'react';
import { Check, FileUp, Hourglass, Info, MapPin, PencilLine, Plus } from 'lucide-react';
import { nav } from '../../router';
import { useStore } from '../../store';
import { useT } from '../../prefs';
import { CATS, vendorById } from '../../data/mock';
import { ME_VENDOR } from '../../data/wave2';
import type { CategoryId, Package } from '../../data/types';
import { effective, feeOf, payAccountOf } from '../booking/money';
import { Button, Chip, Divider, PRESS, Pill, Sheet, TopBar, cx, fmtDate, rm } from '../../components/ui';
import { Card, Field, inputCls, useRows } from './kit';
import { DEFAULT_DAYS, docError, makePlan } from './logic';

const NEW = ['makeup', 'couple', 'bride-assistant', 'inai', 'pelamin', 'photographer', 'venue', 'planning', 'catering', 'catering-2', 'catering-3', 'catering-4', 'kompang', 'mc', 'band'];
const IMAGES = [...NEW, ...NEW.map(n => 'v1/' + n)].map(n => `img/gen/${n}.jpg`);

function PendingNote({ text }: { text: string }) {
  const t = useT();
  return (
    <div role="status" className="w-full flex flex-row items-start gap-3 p-4 rounded-2xl bg-amaran-50">
      <Hourglass className="w-5 h-5 shrink-0 text-amaran" />
      <span className="flex-1 min-w-0 flex flex-col gap-0.5"><span className="w-full text-sm font-semibold text-amaran">{t('Pending re-verification')}</span><span className="w-full text-sm text-body">{t('{detail}. Your existing listing stays live during review.', { detail: text })}</span></span>
    </div>
  );
}

const STATES = ['Selangor', 'WP Kuala Lumpur', 'WP Putrajaya', 'Negeri Sembilan', 'Melaka', 'Perak', 'Johor', 'Pulau Pinang', 'Pahang', 'Kedah'];

/* ---------- V-5.0 profile & packages ---------- */
export function Profile() {
  const { s, set, toast } = useStore();
  const t = useT();
  const v = vendorById(ME_VENDOR)!;
  const [name, setName] = useState(v.name);
  const [cats, setCats] = useState<CategoryId[]>([v.cat]);
  const [about, setAbout] = useState(s.listing.about);
  const [coverage, setCoverage] = useState<string[]>(s.listing.coverageAreas ?? ['Selangor', 'WP Kuala Lumpur', 'WP Putrajaya']);
  const [outFee, setOutFee] = useState<number>(s.listing.outOfAreaFee ?? 150);
  const [gallery, setGallery] = useState(() => [...new Set(s.listing.gallery ?? v.gallery)]);
  const [edit, setEdit] = useState<Package | null>(null);
  const [docErr, setDocErr] = useState('');
  const reverify = (what: string) => { set(p => ({ listing: { ...p.listing, pendingReverify: what } })); toast(t('Submitted for review. Your existing listing stays live.')); };
  const verifiedChanged = name.trim() !== v.name || cats.join() !== v.cat;

  const savePkg = (pk: Package) => {
    set(p => ({ listing: { ...p.listing, packages: p.listing.packages.some(x => x.id === pk.id) ? p.listing.packages.map(x => (x.id === pk.id ? pk : x)) : [...p.listing.packages, pk] } }));
    toast(t('Package "{name}" saved and live', { name: pk.name }));
    setEdit(null);
  };
  const newPkg = (): Package => ({ id: `${ME_VENDOR}-${Date.now() % 100000}`, name: '', price: 0, includes: [], depositPct: 30, plan: makePlan(30, DEFAULT_DAYS[2]) });

  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Profile & Packages')} fallback="/v/lagi" />
      <div className="w-full flex flex-col gap-4 p-5">
        {s.listing.pendingReverify && <PendingNote text={s.listing.pendingReverify} />}

        <Card>
          <h2 className="w-full text-base font-semibold">{t('Verified details')}</h2>
          <p className="w-full text-sm text-muted">{t('Changes to your name, category, or documents require re-verification by our team.')}</p>
          <Field label={t('Business name')} err={!name.trim() ? t('Name cannot be empty') : ''}><input value={name} onChange={e => setName(e.target.value)} className={inputCls(!name.trim())} /></Field>
          <div className="w-full flex flex-col gap-1.5">
            <span className="w-full text-[13px] font-semibold">{t('Categories')}</span>
            <div className="w-full flex flex-row flex-wrap gap-2 py-1">
              {CATS.map(c => <Chip key={c.id} on={cats.includes(c.id)} onClick={() => setCats(cats.includes(c.id) ? cats.filter(x => x !== c.id) : [...cats, c.id])}>{t(c.name)}</Chip>)}
            </div>
          </div>
          <Button variant="secondary" disabled={!verifiedChanged || !name.trim() || !cats.length}
            onClick={() => reverify([name.trim() !== v.name && `Name: ${name.trim()}`, cats.join() !== v.cat && `Category: ${cats.map(c => CATS.find(x => x.id === c)!.name).join(', ')}`].filter(Boolean).join(' · '))}>
            {!verifiedChanged ? t('No changes to submit') : !name.trim() ? t('Enter business name') : !cats.length ? t('Select a category') : t('Submit for review')}
          </Button>
          <Divider />
          <label className="w-full flex flex-row items-center gap-3 min-h-11 cursor-pointer">
            <FileUp className="w-5 h-5 shrink-0 text-hijau" />
            <span className="flex-1 min-w-0 flex flex-col"><span className="w-full text-[15px] font-semibold">{t('Upload new document')}</span><span className="w-full text-xs text-muted">{t('SSM, IC, or halal certificate · PDF/JPG/PNG, max 5 MB')}</span></span>
            <input type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only" onChange={e => {
              const f = e.target.files?.[0]; e.target.value = '';
              if (!f) return;
              const err = docError(f); setDocErr(err);
              if (!err) reverify(`New document: ${f.name}`);
            }} />
          </label>
          {docErr && <span role="alert" className="w-full text-sm text-bahaya">{docErr}</span>}
        </Card>

        <Card>
          <h2 className="w-full text-base font-semibold">{t('About us')}</h2>
          <textarea value={about} onChange={e => setAbout(e.target.value)} rows={4} aria-label={t('About us')} maxLength={600} className={cx(inputCls(), 'resize-none')} />
          <Button variant="secondary" disabled={about === s.listing.about} onClick={() => { set(p => ({ listing: { ...p.listing, about: about.trim() } })); toast(t('Saved. Live on your profile.')); }}>{about === s.listing.about ? t('Saved') : t('Save')}</Button>
        </Card>

        <Card>
          <div className="w-full flex flex-row items-center gap-2">
            <MapPin className="w-5 h-5 shrink-0 text-hijau" />
            <h2 className="flex-1 min-w-0 text-base font-semibold">{t('Coverage areas & out-of-area fee')}</h2>
          </div>
          <p className="w-full text-sm text-muted">{t('Select states you cover with no extra charge. Bookings outside these areas automatically incur a flat transport fee.')}</p>
          <div className="w-full flex flex-row flex-wrap gap-2 py-1">
            {STATES.map(st => {
              const on = coverage.includes(st);
              return (
                <Chip key={st} on={on} onClick={() => setCoverage(on ? coverage.filter(x => x !== st) : [...coverage, st])}>
                  {st}
                </Chip>
              );
            })}
          </div>
          <Field label={t('Flat out-of-area fee (RM)')} hint={t('Shown clearly to customers before they send a request.')}>
            <input
              type="number"
              min={0}
              step={10}
              value={outFee}
              onChange={e => setOutFee(Math.max(0, Number(e.target.value) || 0))}
              className={inputCls()}
            />
          </Field>
          <Button
            variant="secondary"
            disabled={!coverage.length}
            onClick={() => {
              set(p => ({ listing: { ...p.listing, coverageAreas: coverage, outOfAreaFee: outFee } }));
              toast(t('Coverage ({count}) & out-of-area fee {fee} saved', { count: coverage.length, fee: rm(outFee) }));
            }}
          >
            {!coverage.length ? t('Select at least 1 state') : t('Save coverage')}
          </Button>
        </Card>

        <Card>
          <h2 className="w-full text-base font-semibold">{t('Gallery · {count}', { count: gallery.length })}</h2>
          <p className="w-full text-sm text-muted">{t('Select photos to display. Changes go live immediately.')}</p>
          <div className="w-full flex flex-row flex-wrap gap-2">
            {IMAGES.map(src => {
              const on = gallery.includes(src);
              return (
                <button key={src} aria-pressed={on} aria-label={t('Photo {name}', { name: src.split('/').pop() ?? '' })} onClick={() => setGallery(on ? gallery.filter(x => x !== src) : [...gallery, src])}
                  className={cx('relative w-[calc(25%-6px)] aspect-square shrink-0 rounded-xl overflow-hidden', PRESS, on ? 'ring-2 ring-hijau' : 'opacity-70')}>
                  <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" />
                  {on && <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-hijau text-white flex items-center justify-center"><Check className="w-3.5 h-3.5 shrink-0" /></span>}
                </button>
              );
            })}
          </div>
          <Button variant="secondary" disabled={!gallery.length} onClick={() => { set(p => ({ listing: { ...p.listing, gallery } })); toast(t('Gallery saved')); }}>{!gallery.length ? t('Select at least 1 photo') : t('Save gallery')}</Button>
        </Card>

        <Card>
          <h2 className="w-full text-base font-semibold">{t('Packages · {count}', { count: s.listing.packages.length })}</h2>
          {s.listing.packages.map((pk, i) => (
            <div key={pk.id} className="w-full flex flex-col gap-3">
              {i > 0 && <Divider />}
              <div className="w-full flex flex-row items-start gap-3">
                <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="w-full text-[15px] font-semibold">{pk.name}</span>
                  <span className="w-full text-sm font-bold num">{rm(pk.price)}</span>
                  <span className="w-full text-xs text-muted">{pk.includes.join(' · ')}</span>
                </span>
                <button aria-label={t('Edit {name}', { name: pk.name })} onClick={() => setEdit(pk)} className={cx('w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:bg-sunk', PRESS)}><PencilLine className="w-5 h-5 shrink-0" /></button>
              </div>
            </div>
          ))}
          <Button variant="secondary" onClick={() => setEdit(newPkg())}><Plus className="w-4 h-4 shrink-0" />{t('Add package')}</Button>
        </Card>
      </div>
      {edit && <PkgSheet pkg={edit} isNew={!s.listing.packages.some(x => x.id === edit.id)} onClose={() => setEdit(null)} onSave={savePkg} />}
    </div>
  );
}

function PkgSheet({ pkg, isNew, onClose, onSave }: { pkg: Package; isNew: boolean; onClose: () => void; onSave: (p: Package) => void }) {
  const t = useT();
  const [name, setName] = useState(pkg.name);
  const [price, setPrice] = useState(pkg.price ? String(pkg.price) : '');
  const [inc, setInc] = useState(pkg.includes.join('\n'));
  const [tried, setTried] = useState(false);
  const nameErr = tried && !name.trim() ? t('Enter package name') : '';
  const priceErr = tried && !(Number(price) > 0) ? t('Enter price in RM') : '';
  const save = () => {
    setTried(true);
    if (!name.trim() || !(Number(price) > 0)) return;
    onSave({ ...pkg, name: name.trim(), price: Math.round(Number(price)), includes: inc.split('\n').map(x => x.trim()).filter(Boolean) });
  };
  return (
    <Sheet open onClose={onClose} title={isNew ? t('Add package') : t('Edit package')} footer={<><Button variant="secondary" block onClick={onClose}>{t('Cancel')}</Button><Button block onClick={save}>{t('Save')}</Button></>}>
      <Field label={t('Package name')} err={nameErr}><input value={name} onChange={e => setName(e.target.value)} className={inputCls(nameErr)} /></Field>
      <Field label={t('Price (RM)')} err={priceErr}><input value={price} onChange={e => setPrice(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className={inputCls(priceErr)} /></Field>
      <Field label={t('Includes')} hint={t('One item per line')}><textarea value={inc} onChange={e => setInc(e.target.value)} rows={4} className={cx(inputCls(), 'resize-none')} /></Field>
    </Sheet>
  );
}

/* ---------- V-9.0 deposit & instalment rules ---------- */
function PlanCard({ pkg }: { pkg: Package }) {
  const { set, toast } = useStore();
  const t = useT();
  const [dep, setDep] = useState(pkg.depositPct);
  const [days, setDays] = useState(pkg.plan.slice(1).map(i => i.daysBefore ?? 7));
  const plan = makePlan(dep, days);
  const changed = JSON.stringify(plan) !== JSON.stringify(pkg.plan);
  const daysErr = days.some((d, i) => !(d >= 1) || (i > 0 && d >= days[i - 1])) ? t('Days must decrease, e.g. 60 then 7') : '';
  return (
    <Card>
      <span className="w-full flex flex-row items-center gap-2"><span className="flex-1 min-w-0 text-[15px] font-semibold">{pkg.name}</span><span className="w-fit text-sm font-bold num">{rm(pkg.price)}</span></span>
      <Field label={t('Deposit (%)')} hint={t('Typically 30%')}>
        <input type="number" min={10} max={90} step={5} value={dep} onChange={e => setDep(Math.min(90, Math.max(10, Number(e.target.value) || 10)))} className={inputCls()} />
      </Field>
      <div className="w-full flex flex-col gap-1.5">
        <span className="w-full text-[13px] font-semibold">{t('Instalments after deposit')}</span>
        <div className="w-full flex flex-row gap-2 py-1">{[1, 2, 3, 4].map(n => <Chip key={n} on={days.length === n} onClick={() => setDays(DEFAULT_DAYS[n])}>{n}</Chip>)}</div>
      </div>
      {plan.map((p, i) => (
        <div key={i} className="w-full flex flex-row items-center gap-3 text-sm">
          <span className="flex-1 min-w-0 flex flex-col"><span className="w-full font-semibold">{t(p.label)} · {p.pct}%</span><span className="w-full text-xs text-muted num">{rm((pkg.price * p.pct) / 100)}</span></span>
          {p.daysBefore === null ? <span className="w-fit text-xs text-muted">{t('30 days after acceptance')}</span> : (
            <label className="w-fit flex flex-row items-center gap-2 text-xs text-muted">
              <input type="number" min={1} aria-label={t('{label}: days before event', { label: t(p.label) })} value={days[i - 1]} onChange={e => setDays(days.map((d, j) => (j === i - 1 ? Number(e.target.value) : d)))} className="w-[72px] px-3.5 py-2.5 rounded-[10px] bg-surface text-sm num field" />
              {t('days before')}
            </label>
          )}
        </div>
      ))}
      {daysErr && <span role="alert" className="w-full text-sm text-bahaya">{daysErr}</span>}
      <Button variant="secondary" disabled={!changed || !!daysErr} onClick={() => {
        set(p => ({ listing: { ...p.listing, packages: p.listing.packages.map(x => (x.id === pkg.id ? { ...x, depositPct: dep, plan } : x)) } }));
        toast(t('Payment rules for "{name}" saved', { name: pkg.name }));
      }}>{daysErr ? t('Fix days first') : !changed ? t('No changes') : t('Save rules')}</Button>
    </Card>
  );
}

export function Payments() {
  const { s, set, toast } = useStore();
  const t = useT();
  const rows = useRows().filter(b => b.payments.length > 0 || effective(b) === 'deposit_due').sort((a, b) => a.date.localeCompare(b.date));
  const me = vendorById(ME_VENDOR)!;
  const acct = payAccountOf(me);
  const base = me.cancelPolicy;
  const [policy, setPolicy] = useState(s.listing.cancelPolicy ?? base);
  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Payments')} fallback="/v/lagi" />
      <div className="w-full flex flex-col gap-4 p-5">
        <Card>
          <h2 className="w-full text-base font-semibold">{t('Payout account')}</h2>
          <div className="w-full flex flex-col gap-1 p-3.5 rounded-xl bg-sunk">
            <span className="w-full text-sm font-semibold">{acct.bank}</span>
            <span className="w-full text-sm text-body">{acct.holder}</span>
            <span className="w-full font-mono text-sm font-bold tracking-wider num">{acct.number}</span>
          </div>
          <p className="w-full text-xs text-muted">{t('Customers pay this account directly. To change it, contact WEEV (we re-verify it).')}</p>
        </Card>
        <div className="w-full flex flex-row items-start gap-3 p-4 rounded-2xl bg-sunk">
          <Info className="w-5 h-5 shrink-0 text-hijau" />
          <span className="flex-1 min-w-0 text-sm text-body">{t('Changes apply to new bookings only. Accepted or confirmed bookings keep their original schedule.')}</span>
        </div>
        {s.listing.packages.map(pk => <PlanCard key={pk.id + JSON.stringify(pk.plan)} pkg={pk} />)}
        <Card>
          <h2 className="w-full text-base font-semibold">{t('Cancellation policy')}</h2>
          <textarea value={policy} onChange={e => setPolicy(e.target.value)} rows={4} aria-label={t('Cancellation policy')} className={cx(inputCls(), 'resize-none')} />
          <Button variant="secondary" disabled={policy === (s.listing.cancelPolicy ?? base) || !policy.trim()} onClick={() => { set(p => ({ listing: { ...p.listing, cancelPolicy: policy.trim() } })); toast(t('Cancellation policy saved')); }}>{!policy.trim() ? t('Enter a policy') : policy === (s.listing.cancelPolicy ?? base) ? t('Saved') : t('Save policy')}</Button>
        </Card>
        <Card>
          <h2 className="w-full text-base font-semibold">{t('Booking fee & deposit status')}</h2>
          {rows.length === 0 && <p className="w-full text-sm text-muted">{t('No bookings with deposits yet.')}</p>}
          {rows.map((b, i) => {
            const fee = feeOf(b);
            const dep = b.payments[0];
            return (
              <div key={b.id} className="w-full flex flex-col gap-3">
                {i > 0 && <Divider />}
                <button onClick={() => nav(`/v/tempahan/${b.id}`)} className={cx('w-full flex flex-col gap-2 min-h-11 text-left rounded-xl hover:bg-sunk/60 p-2 -mx-2', PRESS)}>
                  <div className="w-full flex flex-col">
                    <span className="w-full text-sm font-semibold">{b.customer}</span>
                    <span className="w-full text-xs text-muted num">{b.id} · {fmtDate(b.date)}</span>
                  </div>
                  <div className="w-full flex flex-row items-center justify-between gap-2 text-xs">
                    <span className="text-body">{t('Date locked (booking fee paid)')}</span>
                    <Pill tone={fee.paidAt ? 'hijau' : 'muted'}>{fee.paidAt ? t('Yes') : t('No')}</Pill>
                  </div>
                  {dep && (
                    <div className="w-full flex flex-row items-center justify-between gap-2 text-xs">
                      <span className="text-body num">{t('Deposit')} · {rm(dep.amount)}</span>
                      <Pill tone={dep.vendorConfirmedAt ? 'hijau' : 'muted'}>
                        {dep.vendorConfirmedAt ? <><Check className="w-3.5 h-3.5 shrink-0" />{t('Received')}</> : t('Not yet')}
                      </Pill>
                    </div>
                  )}
                </button>
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}
