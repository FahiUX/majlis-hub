import { useEffect, useRef, useState } from 'react';
import { Check, FileText, Plus, Trash2, Upload } from 'lucide-react';
import { swap } from '../../router';
import { useStore, TODAY } from '../../store';
import { useT } from '../../prefs';
import { CATS, TOWNS } from '../../data/mock';
import type { Application, CategoryId } from '../../data/types';
import { Button, Chip, EmptyState, PRESS, TopBar, cx } from '../../components/ui';
import { Card, Field, Toggle, inputCls } from './kit';
import { docError, icOk, ssmOk } from './logic';

type Kind = Application['docs'][number]['kind'];
const DOC_LABEL: Record<Kind, string> = { ssm: 'SSM certificate', 'ic-depan': 'IC (front)', 'ic-belakang': 'IC (back)', halal: 'Halal certificate' };
interface Doc { name: string; preview?: string; pct: number }
const STEPS = ['Business', 'Area', 'Documents', 'Profile & packages'];
const COVERS = ['makeup', 'couple', 'bride-assistant', 'inai', 'pelamin', 'photographer', 'venue', 'kompang'].map(n => `img/gen/${n}.jpg`);

function DocSlot({ kind, doc, onFile }: { kind: Kind; doc?: Doc; onFile: (f: File) => void }) {
  const t = useT();
  const [over, setOver] = useState(false);
  return (
    <label onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onFile(f); }}
      className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-xl border border-dashed cursor-pointer focus-within:border-hijau', over ? 'border-hijau bg-pucuk-50' : 'border-line-input bg-surface')}>
      {doc?.preview ? <img src={doc.preview} alt={`${t(DOC_LABEL[kind])} preview`} className="w-12 h-12 shrink-0 rounded-xl object-cover" />
        : <span className="w-12 h-12 shrink-0 rounded-xl bg-sunk text-hijau flex items-center justify-center">{doc ? <FileText className="w-5 h-5 shrink-0" /> : <Upload className="w-5 h-5 shrink-0" />}</span>}
      <span className="flex-1 min-w-0 flex flex-col gap-1">
        <span className="w-full text-sm font-semibold">{t(DOC_LABEL[kind])}</span>
        <span className="w-full text-xs text-muted">{doc ? doc.name : t('Tap or drag a file · PDF/JPG/PNG, max 5 MB')}</span>
        {doc && doc.pct < 100 && <span className="w-full h-1.5 rounded-full bg-sunk overflow-hidden"><span className="block h-full bg-hijau" style={{ width: `${doc.pct}%` }} /></span>}
      </span>
      {doc && (doc.pct < 100 ? <span className="w-fit text-xs font-semibold num">{doc.pct}%</span> : <Check aria-label={t('Uploaded')} className="w-5 h-5 shrink-0 text-hijau" />)}
      <input type="file" accept="application/pdf,image/jpeg,image/png" aria-label={t('Upload {label}', { label: t(DOC_LABEL[kind]) })} className="sr-only" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />
    </label>
  );
}

/** V-1.0 – V-1.3 onboarding stepper. Draft lives in component state; files are not persisted. */
export default function Onboarding() {
  const { set } = useStore();
  const t = useT();
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState(false);
  // step 1
  const [business, setBusiness] = useState('');
  const [cats, setCats] = useState<CategoryId[]>([]);
  const [freelancer, setFreelancer] = useState(false);
  const [ssm, setSsm] = useState('');
  const [ic, setIc] = useState('');
  const [contact, setContact] = useState('');
  const [phone, setPhone] = useState('');
  // step 2
  const [area, setArea] = useState('Bangi');
  const [radius, setRadius] = useState(40);
  const [nationwide, setNationwide] = useState(false);
  // step 3
  const [docs, setDocs] = useState<Partial<Record<Kind, Doc>>>({});
  const [docErr, setDocErr] = useState<Partial<Record<Kind, string>>>({});
  const [expiry, setExpiry] = useState('');
  // step 4
  const [about, setAbout] = useState('');
  const [covers, setCovers] = useState<string[]>([]);
  const [pkgs, setPkgs] = useState([{ name: '', price: '' }]);

  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach(t => window.clearInterval(t)); Object.values(docs).forEach(d => d?.preview && URL.revokeObjectURL(d.preview)); }, []);

  const halal = cats.includes('makeup') || cats.includes('inai');
  const kinds: Kind[] = [...(freelancer ? [] : ['ssm' as Kind]), 'ic-depan', 'ic-belakang', ...(halal ? ['halal' as Kind] : [])];
  const icFmt = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 12); return [d.slice(0, 6), d.slice(6, 8), d.slice(8)].filter(Boolean).join('-'); };

  const errs1 = {
    business: !business.trim() ? t('Enter your business name') : '',
    cats: !cats.length ? t('Select at least one category') : '',
    id: freelancer ? (!icOk(ic) ? t('IC format: 900101-14-5678') : '') : (!ssmOk(ssm) ? t('SSM number must be 12 digits, e.g. 202301045512') : ''),
    contact: !contact.trim() ? t('Enter contact person name') : '',
    phone: phone.replace(/\D/g, '').length < 9 ? t('Invalid phone number') : '',
  };
  const okPkgs = pkgs.filter(p => p.name.trim() && Number(p.price) > 0);
  const stepOk = [
    () => Object.values(errs1).every(e => !e),
    () => nationwide || radius > 0,
    () => kinds.every(k => docs[k]?.pct === 100) && (!halal || !!expiry),
    () => okPkgs.length > 0,
  ][step];

  const upload = (kind: Kind, f: File) => {
    const e = docError(f);
    setDocErr(d => ({ ...d, [kind]: e }));
    if (e) return;
    setDocs(d => ({ ...d, [kind]: { name: f.name, preview: f.type.startsWith('image/') ? URL.createObjectURL(f) : undefined, pct: 0 } }));
    const t = window.setInterval(() => setDocs(d => {
      const cur = d[kind]; if (!cur) return d;
      const pct = Math.min(100, cur.pct + 20);
      if (pct === 100) window.clearInterval(t);
      return { ...d, [kind]: { ...cur, pct } };
    }), 120);
    timers.current.push(t);
  };

  const next = () => {
    setTried(true);
    if (!stepOk()) return;
    setTried(false);
    if (step < 3) return setStep(step + 1);
    const app: Application = {
      id: `AP-${Date.now() % 100000}`, business: business.trim(), cats, freelancer, ssm: freelancer ? '' : ssm, ic: freelancer ? ic : '', contact: contact.trim(), phone: phone.trim(),
      area, radiusKm: nationwide ? 0 : radius, nationwide,
      // files are not persisted: the admin viewer gets a placeholder image per document
      docs: kinds.map(k => ({ kind: k, file: covers[0] ?? 'img/gen/planning.jpg', ...(k === 'halal' ? { expiry } : {}) })),
      about: about.trim(), packages: okPkgs.map(p => ({ name: p.name.trim(), price: Number(p.price) })),
      status: 'submitted', submittedAt: TODAY,
    };
    set(p => ({ applications: [...p.applications, app] }));
    setDone(true);
  };

  if (done) return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Application submitted')} fallback="/v" />
      <EmptyState pose="party-popper" title={t("We'll verify within 2 working days")}
        body={t("Your application for {business} is now in the review queue. We'll reach out to {phone} if any document needs updating.", { business, phone })}
        action={<Button onClick={() => swap('/v')}>{t('Go to dashboard')}</Button>} />
    </div>
  );

  const err = (e: string) => (tried ? e : '');
  return (
    <div className="w-full flex-1 flex flex-col">
      <TopBar title={t('Vendor registration')} fallback="/v/lagi" />
      <div className="w-full flex-1 flex flex-col gap-4 p-5">
        <ol aria-label={t('Registration steps')} className="w-full flex flex-row items-start gap-1">
          {STEPS.map((l, i) => (
            <li key={l} aria-current={i === step ? 'step' : undefined} className="flex-1 min-w-0 flex flex-col items-center gap-1.5 text-center">
              <span className={cx('w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-bold', i < step ? 'bg-hijau text-white' : i === step ? 'border-[1.5px] border-hijau text-hijau bg-surface' : 'border-[1.5px] border-line2 text-muted bg-surface')}>{i < step ? <Check className="w-4 h-4 shrink-0" /> : i + 1}</span>
              <span className={cx('w-full text-xs font-semibold', i <= step ? 'text-ink' : 'text-muted')}>{t(l)}</span>
            </li>
          ))}
        </ol>
        {step === 0 && (
          <Card>
            <Field label={t('Business name')} err={err(errs1.business)}><input value={business} onChange={e => setBusiness(e.target.value)} className={inputCls(err(errs1.business))} /></Field>
            <div className="w-full flex flex-col gap-1.5">
              <span className="w-full text-[13px] font-semibold">{t('Categories')}</span>
              <div className="w-full flex flex-row flex-wrap gap-2 py-1">{CATS.map(c => <Chip key={c.id} on={cats.includes(c.id)} onClick={() => setCats(cats.includes(c.id) ? cats.filter(x => x !== c.id) : [...cats, c.id])}>{t(c.name)}</Chip>)}</div>
              {err(errs1.cats) && <span role="alert" className="w-full text-sm text-bahaya">{errs1.cats}</span>}
            </div>
            <Toggle on={freelancer} onChange={setFreelancer} label={t("I'm a freelancer (no SSM)")} />
            {freelancer
              ? <Field label={t('IC number')} err={err(errs1.id)} hint={t('Format 900101-14-5678')}><input value={ic} inputMode="numeric" onChange={e => setIc(icFmt(e.target.value))} placeholder="900101-14-5678" className={inputCls(err(errs1.id))} /></Field>
              : <Field label={t('SSM number')} err={err(errs1.id)} hint={t('12 digits')}><input value={ssm} inputMode="numeric" maxLength={12} onChange={e => setSsm(e.target.value.replace(/\D/g, ''))} placeholder="202301045512" className={inputCls(err(errs1.id))} /></Field>}
            <Field label={t('Contact person')} err={err(errs1.contact)}><input value={contact} onChange={e => setContact(e.target.value)} className={inputCls(err(errs1.contact))} /></Field>
            <Field label={t('Phone')} err={err(errs1.phone)}><input value={phone} type="tel" onChange={e => setPhone(e.target.value)} placeholder="012-345 6789" className={inputCls(err(errs1.phone))} /></Field>
          </Card>
        )}
        {step === 1 && (
          <Card>
            <Field label={t('Base location')}><select value={area} onChange={e => setArea(e.target.value)} className={inputCls()}>{TOWNS.map(tn => <option key={tn}>{tn}</option>)}</select></Field>
            <Toggle on={nationwide} onChange={setNationwide} label={t('All of Malaysia')} />
            {!nationwide && (
              <label className="w-full flex flex-col gap-1.5">
                <span className="w-full text-[13px] font-semibold">{t('Service radius · {radius} km from {area}', { radius, area })}</span>
                <input type="range" min={5} max={200} step={5} value={radius} onChange={e => setRadius(Number(e.target.value))} className="w-full accent-hijau" />
              </label>
            )}
            <p className="w-full text-sm text-muted">{nationwide ? t('You will appear in searches across Malaysia.') : t('Customers within {radius} km of {area} will see your listing.', { radius, area })}</p>
          </Card>
        )}
        {step === 2 && (
          <Card>
            <p className="w-full text-sm text-muted">{t('Documents are only viewed by the WEEV verification team.')}</p>
            {kinds.map(k => (
              <div key={k} className="w-full flex flex-col gap-1.5">
                <DocSlot kind={k} doc={docs[k]} onFile={f => upload(k, f)} />
                {docErr[k] && <span role="alert" className="w-full text-sm text-bahaya">{t(DOC_LABEL[k])}: {docErr[k]}</span>}
                {tried && !docs[k] && !docErr[k] && <span role="alert" className="w-full text-sm text-bahaya">{t('{label} is required', { label: t(DOC_LABEL[k]) })}</span>}
              </div>
            ))}
            {halal && <Field label={t('Halal certificate expiry date')} err={err(!expiry ? t('Enter expiry date') : '')}><input type="date" min={TODAY} value={expiry} onChange={e => setExpiry(e.target.value)} className={inputCls(err(!expiry ? 'x' : ''))} /></Field>}
          </Card>
        )}
        {step === 3 && (
          <>
            <Card>
              <Field label={t('About your business')}><textarea value={about} onChange={e => setAbout(e.target.value)} rows={3} className={cx(inputCls(), 'resize-none')} /></Field>
              <span className="w-full text-[13px] font-semibold">{t('Cover photos')}</span>
              <div className="w-full flex flex-row flex-wrap gap-2">
                {COVERS.map(src => {
                  const on = covers.includes(src);
                  return (
                    <button key={src} aria-pressed={on} aria-label={t('Photo {name}', { name: src.split('/').pop() ?? '' })} onClick={() => setCovers(on ? covers.filter(x => x !== src) : [...covers, src])}
                      className={cx('w-[calc(25%-6px)] aspect-square shrink-0 rounded-xl overflow-hidden', PRESS, on ? 'ring-2 ring-hijau' : 'opacity-70')}>
                      <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" />
                    </button>
                  );
                })}
              </div>
            </Card>
            <Card>
              <h2 className="w-full text-base font-semibold">{t('Packages')}</h2>
              {pkgs.map((p, i) => (
                <div key={i} className="w-full flex flex-row items-end gap-2">
                  <Field label={t('Package name')}><input value={p.name} onChange={e => setPkgs(pkgs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} className={inputCls()} /></Field>
                  <label className="w-[104px] shrink-0 flex flex-col gap-1.5"><span className="w-full text-[13px] font-semibold">RM</span><input value={p.price} inputMode="numeric" onChange={e => setPkgs(pkgs.map((x, j) => (j === i ? { ...x, price: e.target.value.replace(/\D/g, '') } : x)))} className={inputCls()} /></label>
                  {pkgs.length > 1 && <button aria-label={t('Remove package {n}', { n: i + 1 })} onClick={() => setPkgs(pkgs.filter((_, j) => j !== i))} className={cx('w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-bahaya hover:bg-bahaya-50', PRESS)}><Trash2 className="w-5 h-5 shrink-0" /></button>}
                </div>
              ))}
              <Button variant="secondary" onClick={() => setPkgs([...pkgs, { name: '', price: '' }])}><Plus className="w-4 h-4 shrink-0" />{t('Add package')}</Button>
              {tried && !okPkgs.length && <span role="alert" className="w-full text-sm text-bahaya">{t('Add at least 1 package with an RM price before submitting.')}</span>}
            </Card>
          </>
        )}
      </div>
      <div className="sticky bottom-0 w-full flex flex-row gap-3 p-4 bg-surface border-t border-line">
        {step > 0 && <Button variant="secondary" block onClick={() => { setTried(false); setStep(step - 1); }}>{t('Back')}</Button>}
        <Button block onClick={next}>{step < 3 ? t('Next') : t('Submit for verification')}</Button>
      </div>
    </div>
  );
}
