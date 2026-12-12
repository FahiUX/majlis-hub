import { useState } from 'react';
import { AlertTriangle, BadgeCheck, CircleCheckBig, Clock, FileWarning, ImageOff, ZoomIn, ZoomOut } from 'lucide-react';
import { nav, swap } from '../../router';
import { TODAY, daysBetween, useStore } from '../../store';
import { CATS, catById } from '../../data/mock';
import { EmptyState, Pill, cx, fmtDate, rm } from '../../components/ui';
import type { Application } from '../../data/types';
import { Banner, Btn, Card, Dl, IconBtn, PageHead, Reason, Select, T, Table } from './kit';
import { logEntry, slaLate, stateOf, workingDays } from './logic';

/** verification checklist (A-2.1), also listed read-only in Platform Settings */
export const CHECKS = [
  { id: 'ssm', label: 'SSM matches business name' },
  { id: 'ic', label: 'IC matches contact name' },
  { id: 'halal', label: 'Halal certificate is valid and not expired' },
  { id: 'photos', label: 'Photos and documents are authentic' },
] as const;

const DOC: Record<Application['docs'][number]['kind'], string> = { ssm: 'SSM Certificate', 'ic-depan': 'IC (front)', 'ic-belakang': 'IC (back)', halal: 'Halal Certificate' };
const cats = (a: Application) => a.cats.map(c => catById(c).name).join(', ');

function Sla({ at }: { at: string }) {
  const n = workingDays(at, TODAY);
  const unit = n === 1 ? 'working day' : 'working days';
  return slaLate(at)
    ? <Pill tone="bahaya"><AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden />Past SLA · {n} {unit}</Pill>
    : <Pill tone="hijau"><Clock className="w-3.5 h-3.5 shrink-0" aria-hidden />{n} {unit}</Pill>;
}

/** A-2.0 verification queue: submitted, oldest first */
export function VerifyQueue() {
  const { s } = useStore();
  const [cat, setCat] = useState('');
  const [st, setSt] = useState('');
  const all = s.applications.filter(a => a.status === 'submitted').sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  const rows = all.filter(a => (!cat || a.cats.includes(cat as never)) && (!st || stateOf(a.area) === st));
  const states = [...new Set(all.map(a => stateOf(a.area)))];
  return (
    <>
      <PageHead title="Vendor verification" sub="Submitted applications, oldest first. SLA: review within 2 working days." />
      <div className="w-full flex flex-row items-center gap-3">
        <span className="flex-1 min-w-0 text-sm text-muted">{rows.length} {rows.length === 1 ? 'application' : 'applications'}</span>
        <Select label="Category" value={cat} onChange={setCat} options={[['', 'All categories'], ...CATS.map(c => [c.id, c.name] as [string, string])]} />
        <Select label="State" value={st} onChange={setSt} options={[['', 'All states'], ...states.map(x => [x, x] as [string, string])]} />
      </div>
      {rows.length === 0 ? (
        <Card><EmptyState icon={<CircleCheckBig className="w-6 h-6 shrink-0" />} title="All reviewed" body={all.length ? 'No applications match these filters.' : 'No applications pending verification.'} /></Card>
      ) : (
        <Table label="Verification queue" rows={rows} k={a => a.id} cols={[
          { h: 'Business', w: 'flex-1 min-w-0', c: a => <T strong sub={`${a.id} · ${a.contact}`}>{a.business}</T> },
          { h: 'Category', w: 'w-[170px] shrink-0', c: a => <T sub={a.freelancer ? 'Freelancer' : 'Company'}>{cats(a)}</T> },
          { h: 'Area', w: 'w-[150px] shrink-0', c: a => <T sub={stateOf(a.area)}>{a.area}</T> },
          { h: 'Submitted', w: 'w-[120px] shrink-0', c: a => <T>{fmtDate(a.submittedAt)}</T> },
          { h: 'SLA', w: 'w-[200px] shrink-0', c: a => <Sla at={a.submittedAt} /> },
          { h: 'Action', w: 'w-[110px] shrink-0', c: a => <Btn v="secondary" onClick={() => nav(`/admin/pengesahan/${a.id}`)} aria-label={`Review ${a.business}`}>Review</Btn> },
        ]} />
      )}
    </>
  );
}

/** A-2.1 review one application: documents left, checklist + decision right */
export function VerifyReview({ id }: { id: string }) {
  const { s, set, toast } = useStore();
  const app = s.applications.find(a => a.id === id);
  const [doc, setDoc] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [failed, setFailed] = useState<number[]>([]);
  const [ticks, setTicks] = useState<string[]>([]);
  const [mode, setMode] = useState<'' | 'reject' | 'reupload'>('');
  const [reason, setReason] = useState('');
  if (!app) return <><PageHead title="Application not found" backTo="/admin/pengesahan" /><Card><EmptyState icon={<FileWarning className="w-6 h-6 shrink-0" />} title="Application missing" body={`No application ${id}.`} /></Card></>;

  const halal = app.docs.find(d => d.kind === 'halal');
  const halalDays = halal?.expiry ? daysBetween(TODAY, halal.expiry) : null;
  const halalExpired = halalDays !== null && halalDays < 0;
  const halalSoon = halalDays !== null && halalDays >= 0 && halalDays <= 30;
  const na = (c: string) => (c === 'halal' && !halal) || (c === 'ssm' && !app.ssm);
  const isBroken = (i: number) => !!app.docs[i]?.broken || failed.includes(i);
  const anyBroken = app.docs.some((_, i) => isBroken(i));
  const applicable = CHECKS.filter(c => !na(c.id));
  const allTicked = applicable.every(c => ticks.includes(c.id));
  const open = app.status === 'submitted';

  const decide = (status: Application['status'], action: string, why?: string, msg?: string) => {
    set(p => ({
      applications: p.applications.map(a => a.id === app.id ? { ...a, status, rejectReason: status === 'verified' ? undefined : why } : a),
      audit: [...p.audit, logEntry(action, app.business, why)],
    }));
    toast(msg ?? action);
    swap('/admin/pengesahan');
  };
  const approve = () => decide('verified', 'Approved', halalSoon ? `Reminder: halal certificate expires ${fmtDate(halal!.expiry!)}` : undefined,
    halalSoon ? `${app.business} approved · halal certificate reminder sent` : `${app.business} approved`);
  const reupload = (why: string) => decide('draft', 'Request re-upload', why, 'Re-upload request sent to vendor');

  const d = app.docs[doc];
  return (
    <>
      <PageHead backTo="/admin/pengesahan" title={app.business} sub={`${app.id} · ${cats(app)} · submitted ${fmtDate(app.submittedAt)}`}
        right={open ? <Sla at={app.submittedAt} /> : <Pill tone={app.status === 'verified' ? 'hijau' : 'muted'}>{app.status === 'verified' ? 'Approved' : app.status === 'rejected' ? 'Rejected' : 'Awaiting vendor'}</Pill>} />
      <div className="w-full flex flex-row items-start gap-6">
        <Card title="Documents" className="flex-1 min-w-0" right={
          <div className="w-fit flex flex-row items-center gap-2">
            <IconBtn label="Zoom out" disabled={zoom <= 50 || isBroken(doc)} onClick={() => setZoom(z => z - 25)}><ZoomOut className="w-4 h-4 shrink-0" /></IconBtn>
            <span className="w-[48px] shrink-0 text-center text-sm num" aria-live="polite">{zoom}%</span>
            <IconBtn label="Zoom in" disabled={zoom >= 250 || isBroken(doc)} onClick={() => setZoom(z => z + 25)}><ZoomIn className="w-4 h-4 shrink-0" /></IconBtn>
          </div>}>
          <div role="tablist" aria-label="Documents" className="w-full flex flex-row flex-wrap gap-3">
            {app.docs.map((x, i) => (
              <button key={i} role="tab" aria-selected={i === doc} onClick={() => { setDoc(i); setZoom(100); }}
                className={cx('w-[112px] shrink-0 flex flex-col gap-1.5 p-1.5 rounded-xl border-2 text-left', i === doc ? 'border-hijau' : 'border-transparent hover:border-line')}>
                {isBroken(i)
                  ? <span className="w-full h-[72px] rounded-lg bg-bahaya-50 text-bahaya flex items-center justify-center"><ImageOff className="w-5 h-5 shrink-0" aria-hidden /></span>
                  : <img src={x.file} alt="" className="w-full h-[72px] rounded-lg object-cover" onError={() => setFailed(f => [...f, i])} />}
                <span className="w-full text-xs font-semibold">{DOC[x.kind]}</span>
              </button>
            ))}
          </div>
          <div className="w-full h-[520px] rounded-xl bg-kertas border border-line overflow-auto">
            {isBroken(doc) ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center">
                <span className="w-14 h-14 shrink-0 rounded-full bg-bahaya-50 text-bahaya flex items-center justify-center"><ImageOff className="w-6 h-6 shrink-0" aria-hidden /></span>
                <p className="w-full text-base font-semibold">Failed to load document</p>
                <p className="w-[320px] text-sm text-body">{DOC[d.kind]} could not be opened. Ask the vendor to re-upload this document.</p>
                {open && <Btn onClick={() => reupload(`${DOC[d.kind]} failed to load`)}>Request re-upload</Btn>}
              </div>
            ) : (
              <img src={d.file} alt={`${DOC[d.kind]} ${app.business}`} style={{ width: `${zoom}%` }} className="block h-auto" onError={() => setFailed(f => [...f, doc])} />
            )}
          </div>
          {d.expiry && <p className={cx('w-full text-sm', halalExpired ? 'text-bahaya' : halalSoon ? 'text-amaran' : 'text-body')}>Expiry date: {fmtDate(d.expiry)}{halalDays !== null && (halalExpired ? ' (expired)' : ` (${halalDays} days left)`)}</p>}
        </Card>

        <div className="w-[400px] shrink-0 flex flex-col gap-5">
          <Card title="Checklist">
            <fieldset className="w-full flex flex-col gap-3" disabled={!open}>
              <legend className="sr-only">Verification checklist</legend>
              {CHECKS.map(c => {
                const blocked = c.id === 'halal' && halalExpired;
                return (
                  <label key={c.id} className={cx('w-full min-h-11 flex flex-row items-center gap-3 py-2 text-sm', (na(c.id) || blocked) && 'text-muted')}>
                    <input type="checkbox" className="w-4 h-4 shrink-0 accent-hijau" disabled={na(c.id) || blocked} checked={ticks.includes(c.id)}
                      onChange={e => setTicks(t => e.target.checked ? [...t, c.id] : t.filter(x => x !== c.id))} />
                    <span className="flex-1 min-w-0">{c.label}{na(c.id) && ' · not applicable'}{blocked && ' · certificate expired'}</span>
                  </label>
                );
              })}
            </fieldset>
            {open && halalSoon && <Banner tone="amaran" icon={<AlertTriangle className="w-4 h-4 shrink-0" />}>Halal certificate expires in {halalDays} days ({fmtDate(halal!.expiry!)}). Approving will send a renewal reminder to the vendor.</Banner>}
            {open && anyBroken && <Banner tone="bahaya" icon={<ImageOff className="w-4 h-4 shrink-0" />}>A document failed to load. Request a re-upload before approving.</Banner>}
            {open && mode === '' && (
              <div className="w-full flex flex-col gap-3">
                <div className="w-full flex flex-row">
                  <Btn block onClick={approve} disabled={!allTicked || anyBroken || halalExpired}>
                    <BadgeCheck className="w-4 h-4 shrink-0" />{halalSoon ? 'Approve with reminder' : 'Approve'}
                  </Btn>
                </div>
                {!allTicked && <p className="w-full text-xs text-muted">Check all applicable items to approve.</p>}
                <div className="w-full flex flex-row gap-3">
                  <Btn v="danger" block onClick={() => { setMode('reject'); setReason(''); }}>Reject</Btn>
                  <Btn v="secondary" block onClick={() => { setMode('reupload'); setReason(''); }}>Request re-upload</Btn>
                </div>
              </div>
            )}
            {open && mode !== '' && (
              <div className="w-full flex flex-col gap-3">
                <Reason label={mode === 'reject' ? 'Rejection reason (required)' : 'Documents to re-upload (required)'} value={reason} onChange={setReason} hint="The vendor will see this reason." />
                <div className="w-full flex flex-row gap-3">
                  <Btn v="secondary" block onClick={() => setMode('')}>Cancel</Btn>
                  <Btn v={mode === 'reject' ? 'dangerSolid' : 'primary'} block disabled={!reason.trim()}
                    onClick={() => mode === 'reject' ? decide('rejected', 'Rejected', reason.trim(), `${app.business} rejected`) : reupload(reason.trim())}>
                    {mode === 'reject' ? 'Confirm reject' : 'Send request'}
                  </Btn>
                </div>
              </div>
            )}
            {!open && app.rejectReason && <Banner tone="info" icon={<FileWarning className="w-4 h-4 shrink-0" />}>Reason: {app.rejectReason}</Banner>}
          </Card>
          <Card title="Applicant details">
            <Dl rows={[
              ['Type', app.freelancer ? 'Freelancer (individual)' : 'Registered company'],
              ['SSM No.', app.ssm || '—'],
              ['IC No.', app.ic || '—'],
              ['Contact', app.contact],
              ['Phone', app.phone],
              ['Area', `${app.area}, ${stateOf(app.area)}`],
              ['Coverage', app.nationwide ? 'Nationwide (Malaysia)' : `${app.radiusKm} km`],
              ['About', app.about],
            ]} />
          </Card>
          <Card title="Packages">
            <ul className="w-full flex flex-col gap-2">
              {app.packages.map(p => (
                <li key={p.name} className="w-full flex flex-row items-center gap-3 text-sm">
                  <span className="flex-1 min-w-0">{p.name}</span>
                  <span className="w-fit shrink-0 font-semibold num">{rm(p.price)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
