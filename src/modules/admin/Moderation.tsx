import { useState } from 'react';
import { AlertTriangle, Ban, CircleCheckBig, EyeOff, Flag, MessageSquare, Play, ShieldAlert, Video } from 'lucide-react';
import { useStore } from '../../store';
import { vendorById } from '../../data/mock';
import { EmptyState, Pill, Stars, fmtDate } from '../../components/ui';
import type { ContentReport, ReviewReport, VendorReport } from '../../data/types';
import { Banner, Btn, Card, Dl, Drawer, PageHead, Reason, T, Table, Tabs } from './kit';
import { logEntry } from './logic';
import { ME_VENDOR } from '../../data/wave2';

const vName = (id: number) => vendorById(id)?.name ?? `Vendor ${id}`;

const RR_OUT: Record<ReviewReport['status'], [string, 'hijau' | 'muted' | 'amaran']> = { open: ['Open', 'amaran'], kept: ['Kept', 'hijau'], hidden: ['Hidden', 'muted'] };

/** A-5.0 reported reviews */
export function ReviewQueue() {
  const { s, set, toast } = useStore();
  const [tab, setTab] = useState('open');
  const [openId, setOpenId] = useState<string | null>(null);
  const [hiding, setHiding] = useState(false);
  const [reason, setReason] = useState('');
  const rows = s.reviewReports.filter(r => (tab === 'open') === (r.status === 'open'));
  const cur = s.reviewReports.find(r => r.id === openId);
  const close = () => { setOpenId(null); setHiding(false); setReason(''); };

  const decide = (r: ReviewReport, status: 'kept' | 'hidden', why?: string) => {
    set(p => ({
      reviewReports: p.reviewReports.map(x => x.id === r.id ? { ...x, status, note: why } : x),
      hiddenReviews: status === 'hidden' ? [...p.hiddenReviews, `${r.vendorId}|${r.review.name}|${r.review.date}`] : p.hiddenReviews,
      audit: [...p.audit, logEntry(status === 'hidden' ? 'Hide review' : 'Keep review', `${vName(r.vendorId)} · ${r.review.name}'s review`, why)],
    }));
    toast(status === 'hidden' ? 'Review hidden · kept in record' : 'Review kept');
    close();
  };

  return (
    <>
      <PageHead title="Reported reviews" sub="Hidden reviews remain on record for transparency." />
      <Tabs tabs={[['open', `Open (${s.reviewReports.filter(r => r.status === 'open').length})`], ['done', 'Resolved']]} on={tab} set={setTab} />
      {rows.length === 0 ? <Card><EmptyState icon={<CircleCheckBig className="w-6 h-6 shrink-0" />} title="No reports" body={tab === 'open' ? 'All review reports have been reviewed.' : 'No resolved reports yet.'} /></Card> : (
        <Table label="Review reports" rows={rows} k={r => r.id} h="h-[64px]" cols={[
          { h: 'Vendor', w: 'w-[190px] shrink-0', c: r => <T strong sub={r.id}>{vName(r.vendorId)}</T> },
          { h: 'Review', w: 'flex-1 min-w-0', c: r => <T sub={`${r.review.name} · ${r.review.rating}/5 · ${r.review.date}`}>{r.review.text}</T> },
          { h: 'Report reason', w: 'w-[190px] shrink-0', c: r => <T sub={`by ${r.reporter}`}>{r.reason}</T> },
          { h: 'Status', w: 'w-[130px] shrink-0', c: r => <Pill tone={RR_OUT[r.status][1]}>{RR_OUT[r.status][0]}</Pill> },
          { h: 'Action', w: 'w-[100px] shrink-0', c: r => <Btn v="secondary" onClick={() => setOpenId(r.id)} aria-label={`Review report ${r.id}`}>Review</Btn> },
        ]} />
      )}
      {cur && (
        <Drawer title={`Report ${cur.id}`} onClose={close} footer={cur.status !== 'open' ? undefined : hiding ? <>
          <Btn v="secondary" block onClick={() => setHiding(false)}>Cancel</Btn>
          <Btn v="dangerSolid" block disabled={!reason.trim()} onClick={() => decide(cur, 'hidden', reason.trim())}>Confirm hide</Btn>
        </> : <>
          <Btn v="secondary" block onClick={() => decide(cur, 'kept')}>Keep</Btn>
          <Btn v="danger" block onClick={() => setHiding(true)}><EyeOff className="w-4 h-4 shrink-0" />Hide</Btn>
        </>}>
          <Dl rows={[['Vendor', vName(cur.vendorId)], ['Reported by', cur.reporter], ['Reported on', fmtDate(cur.at)], ['Reason', cur.reason]]} />
          <figure className="w-full flex flex-col gap-2 p-4 rounded-xl bg-kertas border border-line">
            <div className="w-full flex flex-row items-center gap-2">
              <span className="flex-1 min-w-0 text-sm font-semibold">{cur.review.name}</span>
              <Stars n={cur.review.rating} />
            </div>
            <blockquote className="w-full text-sm text-body">{cur.review.text}</blockquote>
            <figcaption className="w-full text-xs text-muted">{cur.review.date}</figcaption>
          </figure>
          {cur.status !== 'open' && <Banner tone="info" icon={<CircleCheckBig className="w-4 h-4 shrink-0" />}>
            <span className="w-full font-semibold">{RR_OUT[cur.status][0]}</span>
            {cur.note && <span className="w-full">Reason: {cur.note}</span>}
            {cur.status === 'hidden' && <span className="w-full">Review is hidden from public view but remains on record.</span>}
          </Banner>}
          {cur.status === 'open' && hiding && <Reason label="Reason for hiding (required)" value={reason} onChange={setReason} hint="Recorded in the audit log. Review remains on record." />}
        </Drawer>
      )}
    </>
  );
}

/** auto-flag rules (A-7.0), read-only */
const BANNED = ['DM WhatsApp', 'WhatsApp me', 'cheaper elsewhere', 'scammer', 'scam', 'instant loan'];
const REPEAT = 3;
const CR_OUT: Record<ContentReport['status'], [string, 'hijau' | 'muted' | 'amaran' | 'bahaya']> = { open: ['Open', 'amaran'], approved: ['Approved', 'hijau'], removed: ['Removed', 'bahaya'], warned: ['Warned', 'amaran'] };
const total = (r: ContentReport) => Object.values(r.reasons).reduce((a, b) => a + b, 0);

/** A-7.0 video & comment moderation */
export function ContentQueue() {
  const { s, set, toast } = useStore();
  const [tab, setTab] = useState('open');
  const [openId, setOpenId] = useState<string | null>(null);
  const [mode, setMode] = useState<'' | 'removed' | 'warned'>('');
  const [reason, setReason] = useState('');
  const rows = s.contentReports.filter(r => (tab === 'open') === (r.status === 'open'));
  const cur = s.contentReports.find(r => r.id === openId);
  const close = () => { setOpenId(null); setMode(''); setReason(''); };

  const decide = (r: ContentReport, status: 'approved' | 'removed' | 'warned', why?: string) => {
    const action = { approved: 'Approve content', removed: 'Remove content', warned: 'Warn vendor' }[status];
    set(p => ({
      contentReports: p.contentReports.map(x => x.id === r.id ? { ...x, status, note: why } : x),
      // the demo vendor's own video: mirror the decision so the vendor app shows it
      videos: r.kind === 'video' && r.vendorId === ME_VENDOR && status !== 'warned'
        ? p.videos.map(v => v.title === r.title ? (status === 'removed' ? { ...v, status: 'removed' as const, reason: why } : { ...v, status: 'live' as const, reason: undefined }) : v)
        : p.videos,
      audit: [...p.audit, logEntry(action, `${vName(r.vendorId)} · ${r.title}`, why)],
    }));
    toast(status === 'approved' ? 'Content approved' : status === 'removed' ? 'Content removed · vendor notified' : 'Warning sent to vendor');
    close();
  };

  return (
    <>
      <PageHead title="Reported content" sub="Videos and comments reported by users or auto-flagged." />
      <div className="w-full flex flex-col gap-4">
          <Tabs tabs={[['open', `Open (${s.contentReports.filter(r => r.status === 'open').length})`], ['done', 'Resolved']]} on={tab} set={setTab} />
          {rows.length === 0 ? <Card><EmptyState icon={<CircleCheckBig className="w-6 h-6 shrink-0" />} title="No reports" body={tab === 'open' ? 'All content has been reviewed.' : 'No resolved reports yet.'} /></Card> : (
            <Table label="Content reports" rows={rows} k={r => r.id} h="h-[64px]" cols={[
              { h: 'Content', w: 'flex-1 min-w-0', c: r => <>
                <span className="w-8 h-8 shrink-0 rounded-lg bg-pucuk-50 text-hijau flex items-center justify-center" aria-label={r.kind === 'video' ? 'Video' : 'Comment'}>{r.kind === 'video' ? <Video className="w-4 h-4 shrink-0" /> : <MessageSquare className="w-4 h-4 shrink-0" />}</span>
                <T strong sub={vName(r.vendorId)}>{r.kind === 'comment' && r.text ? r.text : r.title}</T></> },
              { h: 'Reports', w: 'w-[90px] shrink-0', c: r => <T sub="reports">{total(r)}</T> },
              { h: 'Auto-flag', w: 'w-[240px] shrink-0', c: r => r.autoFlag ? <T sub={fmtDate(r.at)}>{r.autoFlag}</T> : <T>—</T> },
              { h: 'Status', w: 'w-[130px] shrink-0', c: r => <Pill tone={CR_OUT[r.status][1]}>{CR_OUT[r.status][0]}</Pill> },
              { h: 'Action', w: 'w-[120px] shrink-0', c: r => <Btn v="secondary" onClick={() => setOpenId(r.id)} aria-label={`Preview ${r.id}`}>Preview</Btn> },
            ]} />
          )}
        <Card title="Auto-flag rules" right={<span className="w-fit shrink-0 text-xs text-muted">Read-only · managed by engineering</span>}>
          <div className="w-full flex flex-row items-start gap-8">
          <div className="flex-1 min-w-0 flex flex-col gap-2">
            <span className="w-full text-sm font-semibold">Banned keywords</span>
            <div className="w-full flex flex-row flex-wrap gap-1.5">{BANNED.map(w => <Pill key={w} tone="muted">{w}</Pill>)}</div>
          </div>
          <div className="w-[240px] shrink-0 flex flex-col gap-1">
            <span className="w-full text-sm font-semibold">Repeat reports</span>
            <span className="w-full text-sm text-body">Flagged at {REPEAT} or more reports.</span>
          </div>
          <div className="w-[240px] shrink-0 flex flex-col gap-1">
            <span className="w-full text-sm font-semibold">New videos</span>
            <span className="w-full text-sm text-body">Detected music or children's faces: reviewed before publishing.</span>
          </div>
          </div>
        </Card>
      </div>
      {cur && (
        <Drawer title={cur.kind === 'video' ? 'Video preview' : 'Comment preview'} onClose={close} footer={cur.status !== 'open' ? undefined : mode ? <>
          <Btn v="secondary" block onClick={() => setMode('')}>Cancel</Btn>
          <Btn v={mode === 'removed' ? 'dangerSolid' : 'primary'} block disabled={!reason.trim()} onClick={() => decide(cur, mode, reason.trim())}>{mode === 'removed' ? 'Confirm remove' : 'Send warning'}</Btn>
        </> : <>
          <Btn v="primary" block onClick={() => decide(cur, 'approved')}>Approve</Btn>
          <Btn v="secondary" block onClick={() => setMode('warned')}><ShieldAlert className="w-4 h-4 shrink-0" />Warn</Btn>
          <Btn v="danger" block onClick={() => setMode('removed')}>Remove</Btn>
        </>}>
          {cur.kind === 'video' ? (
            <div className="relative w-full h-[420px] shrink-0 rounded-xl overflow-hidden bg-ink">
              {cur.poster && <img src={cur.poster} alt={`Video thumbnail: ${cur.title}`} className="w-full h-full object-cover opacity-80" />}
              <span className="absolute inset-0 flex items-center justify-center" aria-hidden><span className="w-14 h-14 rounded-full bg-white/90 text-ink flex items-center justify-center"><Play className="w-6 h-6 shrink-0 fill-ink" /></span></span>
            </div>
          ) : (
            <blockquote className="w-full p-4 rounded-xl bg-kertas border border-line text-sm text-body">“{cur.text}”</blockquote>
          )}
          <Dl rows={[['Title', cur.title], ['Vendor', vName(cur.vendorId)], ['Reported', fmtDate(cur.at)]]} />
          {cur.autoFlag && <Banner tone="amaran" icon={<Flag className="w-4 h-4 shrink-0" />}>Auto-flag: {cur.autoFlag}</Banner>}
          <div className="w-full flex flex-col gap-2">
            <span className="w-full text-sm font-semibold">Report reasons</span>
            <ul className="w-full flex flex-col gap-1.5">
              {Object.entries(cur.reasons).map(([k, n]) => (
                <li key={k} className="w-full flex flex-row items-center gap-3 text-sm"><span className="flex-1 min-w-0">{k}</span><span className="w-fit shrink-0 font-semibold num">×{n}</span></li>
              ))}
            </ul>
          </div>
          {cur.status !== 'open' && <Banner tone="info" icon={<CircleCheckBig className="w-4 h-4 shrink-0" />}><span className="w-full font-semibold">{CR_OUT[cur.status][0]}</span>{cur.note && <span className="w-full">Reason: {cur.note}</span>}</Banner>}
          {cur.status === 'open' && mode && <>
            {mode === 'removed' && <Banner tone="bahaya" icon={<AlertTriangle className="w-4 h-4 shrink-0" />}>Content will be removed and the vendor will be notified with this reason.</Banner>}
            <Reason label={mode === 'removed' ? 'Reason for removal (required)' : 'Warning message to vendor (required)'} value={reason} onChange={setReason} hint="Recorded in the audit log." />
          </>}
        </Drawer>
      )}
    </>
  );
}

const VR_OUT: Record<VendorReport['status'], [string, 'amaran' | 'muted' | 'bahaya']> = {
  open: ['Open', 'amaran'],
  dismissed: ['Dismissed', 'muted'],
  suspended: ['Vendor suspended', 'bahaya'],
};

/** Reported Vendors Queue (17 Nov team spec: report scammer -> permanently remove/suspend) */
export function VendorReportQueue() {
  const { s, set, toast } = useStore();
  const [tab, setTab] = useState('open');
  const [openId, setOpenId] = useState<string | null>(null);
  const [suspending, setSuspending] = useState(false);
  const [note, setNote] = useState('');
  const rows = s.vendorReports.filter(r => (tab === 'open') === (r.status === 'open'));
  const cur = s.vendorReports.find(r => r.id === openId);
  const close = () => { setOpenId(null); setSuspending(false); setNote(''); };

  const decide = (r: VendorReport, status: 'dismissed' | 'suspended', why?: string) => {
    set(p => ({
      vendorReports: p.vendorReports.map(x => x.id === r.id ? { ...x, status, note: why } : x),
      suspended: status === 'suspended' && !p.suspended.includes(r.vendorId) ? [...p.suspended, r.vendorId] : p.suspended,
      audit: [...p.audit, logEntry(status === 'suspended' ? 'Suspend vendor (report)' : 'Dismiss vendor report', `${vName(r.vendorId)} · ${r.id}`, why)],
    }));
    toast(status === 'suspended' ? `${vName(r.vendorId)} suspended immediately from WEEV` : 'Report closed without action');
    close();
  };

  return (
    <>
      <PageHead title="Vendor reports & anti-scam" sub="Vendors proven to scam or steal portfolios are immediately suspended from the customer app." />
      <Tabs tabs={[['open', `Open (${s.vendorReports.filter(r => r.status === 'open').length})`], ['done', 'Resolved']]} on={tab} set={setTab} />
      {rows.length === 0 ? <Card><EmptyState icon={<CircleCheckBig className="w-6 h-6 shrink-0" />} title="No vendor reports" body={tab === 'open' ? 'All vendor reports have been reviewed.' : 'No resolved reports yet.'} /></Card> : (
        <Table label="Vendor reports" rows={rows} k={r => r.id} h="h-[64px]" cols={[
          { h: 'Vendor', w: 'w-[200px] shrink-0', c: r => <T strong sub={r.id}>{vName(r.vendorId)}</T> },
          { h: 'Report reason', w: 'flex-1 min-w-0', c: r => <T sub={r.detail ?? `by ${r.reporter}`}>{r.reason}</T> },
          { h: 'Reporter', w: 'w-[140px] shrink-0', c: r => <T sub={fmtDate(r.at)}>{r.reporter}</T> },
          { h: 'Status', w: 'w-[140px] shrink-0', c: r => <Pill tone={VR_OUT[r.status][1]}>{VR_OUT[r.status][0]}</Pill> },
          { h: 'Action', w: 'w-[100px] shrink-0', c: r => <Btn v="secondary" onClick={() => setOpenId(r.id)} aria-label={`Review ${r.id}`}>Review</Btn> },
        ]} />
      )}
      {cur && (
        <Drawer title={`Vendor report ${cur.id}`} onClose={close} footer={cur.status !== 'open' ? undefined : suspending ? <>
          <Btn v="secondary" block onClick={() => setSuspending(false)}>Cancel</Btn>
          <Btn v="dangerSolid" block disabled={!note.trim()} onClick={() => decide(cur, 'suspended', note.trim())}>Confirm suspend vendor</Btn>
        </> : <>
          <Btn v="secondary" block onClick={() => decide(cur, 'dismissed', 'Insufficient evidence')}>Dismiss report</Btn>
          <Btn v="danger" block onClick={() => setSuspending(true)}><Ban className="w-4 h-4 shrink-0" />Suspend vendor</Btn>
        </>}>
          <Dl rows={[['Vendor', vName(cur.vendorId)], ['Reported by', cur.reporter], ['Reported on', fmtDate(cur.at)], ['Primary reason', cur.reason]]} />
          {cur.detail && <blockquote className="w-full p-4 rounded-xl bg-kertas border border-line text-sm text-body">“{cur.detail}”</blockquote>}
          {cur.status !== 'open' && <Banner tone={cur.status === 'suspended' ? 'bahaya' : 'info'} icon={<CircleCheckBig className="w-4 h-4 shrink-0" />}>
            <span className="w-full font-semibold">{VR_OUT[cur.status][0]}</span>
            {cur.note && <span className="w-full">Note: {cur.note}</span>}
          </Banner>}
          {cur.status === 'open' && suspending && <>
            <Banner tone="bahaya" icon={<ShieldAlert className="w-4 h-4 shrink-0" />}>Vendor will be immediately hidden from WEEV search and public profiles.</Banner>
            <Reason label="Suspension reason (required)" value={note} onChange={setNote} hint="Permanently recorded in the admin audit log." />
          </>}
        </Drawer>
      )}
    </>
  );
}
