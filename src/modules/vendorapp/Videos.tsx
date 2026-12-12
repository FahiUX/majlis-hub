import { useEffect, useRef, useState } from 'react';
import { CircleCheckBig, Eye, Heart, Hourglass, Loader2, Lock, MessageCircle, MousePointerClick, PencilLine, Pin, Send, Trash2, Upload as UploadIcon } from 'lucide-react';
import { nav, swap } from '../../router';
import { useStore } from '../../store';
import { useT } from '../../prefs';
import { CATS, vendorById } from '../../data/mock';
import { ME_VENDOR } from '../../data/wave2';
import type { CategoryId, VendorVideo } from '../../data/types';
import { Button, EmptyState, PRESS, Pill, Sheet, TopBar, cx } from '../../components/ui';
import { Field, inputCls } from './kit';
import { flagged, videoError } from './logic';

const n = (x: number) => (x >= 1000 ? (x / 1000).toFixed(1).replace('.0', '') + 'K' : String(x));
const STATUS: Record<VendorVideo['status'], [string, 'hijau' | 'amaran' | 'bahaya' | 'muted']> = {
  live: ['Live', 'hijau'], review: ['In review', 'amaran'], removed: ['Removed', 'bahaya'], processing: ['Processing', 'muted'],
};

function Locked() {
  const t = useT();
  return (
    <EmptyState pose="head-scratch" title={t('Complete verification first')}
      body={t('Only verified vendors can upload videos to Inspiration.')} action={<Button onClick={() => nav('/v')}>{t('View verification status')}</Button>} />
  );
}

/* ---------- V-8.1 manage & insights ---------- */
export function Videos() {
  const { s, set, toast } = useStore();
  const t = useT();
  const verified = s.listing.status === 'verified';
  const [edit, setEdit] = useState<VendorVideo | null>(null);
  const [del, setDel] = useState<VendorVideo | null>(null);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const save = () => {
    if (!edit || !title.trim()) return;
    set(p => ({ videos: p.videos.map(v => (v.id === edit.id ? { ...v, title: title.trim(), desc: desc.trim() } : v)) }));
    toast(t('Video updated')); setEdit(null);
  };
  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('My videos')} fallback="/v" />
      {!verified && s.videos.length === 0 ? <Locked /> : s.videos.length === 0 ? (
        <EmptyState pose="pointing" title={t('Your first video can attract 3× more enquiries')}
          body={t('Short 60-second clips of your work appear in Inspiration.')} action={<Button onClick={() => nav('/v/video/baru')}><UploadIcon className="w-4 h-4 shrink-0" />{t('Upload video')}</Button>} />
      ) : (
        <div className="w-full flex flex-col gap-3 p-5">
          {verified ? <Button onClick={() => nav('/v/video/baru')}><UploadIcon className="w-4 h-4 shrink-0" />{t('Upload video')}</Button> : (
            <div className="w-full flex flex-row items-center gap-2 p-4 rounded-2xl bg-amaran-50 text-sm text-amaran"><Lock className="w-4 h-4 shrink-0" /><span className="flex-1 min-w-0">{t('Uploads locked. Complete verification first.')}</span></div>
          )}
          {s.videos.map(v => (
            <article key={v.id} className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-surface shadow-card">
              <div className="w-full flex flex-row items-start gap-3">
                <img src={v.poster} alt="" className="w-[72px] h-[128px] shrink-0 rounded-xl object-cover" />
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <span className="w-full text-[15px] font-semibold">{v.title}</span>
                  <span className="w-full text-xs text-muted">{[v.loc, v.tags].filter(Boolean).join(' · ')}</span>
                  <div className="w-full flex flex-row flex-wrap gap-1.5">
                    <Pill tone={STATUS[v.status][1]}>{v.status === 'review' && <Hourglass className="w-3.5 h-3.5 shrink-0" />}{v.status === 'live' && <CircleCheckBig className="w-3.5 h-3.5 shrink-0" />}{t(STATUS[v.status][0])}</Pill>
                    {v.pinned && <Pill tone="muted"><Pin className="w-3.5 h-3.5 shrink-0" />{t('Pinned')}</Pill>}
                  </div>
                  {v.status === 'removed' && v.reason && <span className="w-full text-xs text-bahaya">{t('Reason: {reason}', { reason: t(v.reason) })}</span>}
                </div>
              </div>
              <div className="w-full flex flex-row flex-wrap gap-x-4 gap-y-1 text-xs text-body num">
                {([[Eye, v.views, t('views')], [Heart, v.likes, t('likes')], [MessageCircle, v.comments, t('comments')], [MousePointerClick, v.profileTaps, t('profile taps')], [Send, v.enquiries, t('enquiries')]] as const).map(([I, x, l]) => (
                  <span key={l} className="w-fit flex flex-row items-center gap-1"><I className="w-3.5 h-3.5 shrink-0 text-muted" />{n(x)} {l}</span>
                ))}
              </div>
              <div className="w-full flex flex-row gap-2">
                <Button variant="secondary" block onClick={() => { setEdit(v); setTitle(v.title); setDesc(v.desc); }}><PencilLine className="w-4 h-4 shrink-0" />{t('Edit')}</Button>
                {v.status === 'live' && !v.pinned && <Button variant="secondary" block onClick={() => { set(p => ({ videos: p.videos.map(x => ({ ...x, pinned: x.id === v.id })) })); toast(t('Pinned to profile')); }}><Pin className="w-4 h-4 shrink-0" />{t('Pin')}</Button>}
                <button aria-label={t('Delete {title}', { title: v.title })} onClick={() => setDel(v)} className={cx('w-12 h-12 shrink-0 rounded-[10px] border border-bahaya/40 text-bahaya hover:bg-bahaya-50 flex items-center justify-center', PRESS)}><Trash2 className="w-5 h-5 shrink-0" /></button>
              </div>
            </article>
          ))}
        </div>
      )}
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={t('Edit video')} footer={<><Button variant="secondary" block onClick={() => setEdit(null)}>{t('Cancel')}</Button><Button block disabled={!title.trim()} onClick={save}>{!title.trim() ? t('Enter a title') : t('Save')}</Button></>}>
        <Field label={t('Title · {count}/80', { count: title.length })} err={!title.trim() ? t('Enter a title') : ''}><input value={title} maxLength={80} onChange={e => setTitle(e.target.value)} className={inputCls(!title.trim())} /></Field>
        <Field label={t('Description · {count}/300', { count: desc.length })}><textarea value={desc} maxLength={300} rows={4} onChange={e => setDesc(e.target.value)} className={cx(inputCls(), 'resize-none')} /></Field>
      </Sheet>
      <Sheet open={!!del} onClose={() => setDel(null)} title={t('Delete video?')} footer={<><Button variant="secondary" block onClick={() => setDel(null)}>{t('Keep video')}</Button><Button variant="danger" block onClick={() => { set(p => ({ videos: p.videos.filter(x => x.id !== del!.id) })); toast(t('Video deleted')); setDel(null); }}>{t('Delete')}</Button></>}>
        <p className="w-full text-sm text-body">{t('"{title}" will be removed from Inspiration and your profile. Stats cannot be recovered.', { title: del?.title ?? '' })}</p>
      </Sheet>
    </div>
  );
}

/* ---------- V-8.0 upload ---------- */
type Phase = 'form' | 'upload' | 'processing' | 'done';

export function Upload() {
  const { s, set } = useStore();
  const t = useT();
  const v = vendorById(ME_VENDOR)!;
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [dur, setDur] = useState(0);
  const [err, setErr] = useState('');
  const [cover, setCover] = useState(0);
  const [title, setTitle] = useState('');
  const [loc, setLoc] = useState(v.area);
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState<CategoryId>(v.cat);
  const [tags, setTags] = useState('');
  const [pkg, setPkg] = useState('');
  const [tried, setTried] = useState(false);
  const [phase, setPhase] = useState<Phase>('form');
  const [pct, setPct] = useState(0);
  const [result, setResult] = useState<VendorVideo['status']>('live');
  const vid = useRef<HTMLVideoElement>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => { window.clearInterval(timer.current); if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => { if (vid.current) vid.current.currentTime = cover; }, [cover]);

  if (s.listing.status !== 'verified') return <div className="w-full flex flex-col"><TopBar title={t('Upload video')} fallback="/v/video" /><Locked /></div>;

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (url) URL.revokeObjectURL(url);
    setFile(null); setUrl(''); setDur(0);
    const e = videoError(f);
    if (e) return setErr(e);
    const u = URL.createObjectURL(f);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      const e2 = videoError(f, probe.duration);
      if (e2) { URL.revokeObjectURL(u); return setErr(e2); }
      setErr(''); setFile(f); setUrl(u); setDur(probe.duration); setCover(0);
    };
    probe.onerror = () => { URL.revokeObjectURL(u); setErr(t('Could not read video. Try another MP4 or MOV file.')); };
    probe.src = u;
  };

  const titleErr = tried && !title.trim() ? t('Enter a video title') : '';
  const submit = () => {
    setTried(true);
    if (!file || !title.trim()) return;
    setPhase('upload'); setPct(0);
    let p = 0;
    timer.current = window.setInterval(() => {
      p += 10; setPct(p);
      if (p < 100) return;
      window.clearInterval(timer.current);
      setPhase('processing');
      timer.current = window.setTimeout(() => {
        const status = flagged(`${title} ${desc} ${tags}`) ? 'review' : 'live';
        setResult(status);
        set(st => ({ videos: [{ id: Date.now() % 1e6, title: title.trim(), loc: loc.trim() || v.area, desc: desc.trim(), tags: tags.trim(), poster: 'img/gen/makeup.jpg', status, views: 0, likes: 0, comments: 0, profileTaps: 0, enquiries: 0, packageId: pkg || undefined }, ...st.videos] }));
        setPhase('done');
      }, 1200);
    }, 150);
  };

  if (phase !== 'form') return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Upload video')} fallback="/v/video" />
      <div className="w-full flex flex-col items-center gap-4 p-5 text-center">
        {phase === 'upload' && (
          <div role="status" className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
            <span className="w-full text-base font-semibold">{t('Uploading… {pct}%', { pct })}</span>
            <div className="w-full h-2 rounded-full bg-sunk overflow-hidden"><div className="h-full bg-hijau" style={{ width: `${pct}%` }} /></div>
          </div>
        )}
        {phase === 'processing' && (
          <div role="status" className="w-full flex flex-col items-center gap-3 p-5 rounded-2xl bg-surface shadow-card">
            <Loader2 className="w-7 h-7 shrink-0 animate-spin text-hijau" />
            <span className="w-full text-base font-semibold">{t('Processing & auto-checking…')}</span>
          </div>
        )}
        {phase === 'done' && (
          <EmptyState pose={result === 'live' ? 'party-popper' : 'checklist'}
            title={result === 'live' ? t('Your video is now Live') : t('Video in review')}
            body={result === 'live' ? t('Your video appears in Inspiration and on your profile.') : t('Auto-check flagged words that need review. An admin will check within 1 working day.')}
            action={<Button onClick={() => swap('/v/video')}>{t('View my videos')}</Button>} />
        )}
      </div>
    </div>
  );

  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Upload video')} fallback="/v/video" />
      <div className="w-full flex flex-col gap-4 p-5">
        <label className={cx('w-full flex flex-col items-center gap-2 p-6 rounded-2xl border-2 border-dashed text-center cursor-pointer focus-within:border-hijau', err ? 'border-bahaya bg-bahaya-50' : 'border-line-input bg-surface')}>
          <UploadIcon className="w-6 h-6 shrink-0 text-hijau" />
          <span className="w-full text-[15px] font-semibold">{file ? file.name : t('Choose a video')}</span>
          <span className="w-full text-xs text-muted">{t('MP4 or MOV · max 60s · 100 MB · vertical 9:16 recommended')}</span>
          <input type="file" accept="video/mp4,video/quicktime" aria-label={t('Choose video file')} className="sr-only" onChange={e => { pick(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        {err && <span role="alert" className="w-full text-sm font-semibold text-bahaya">{err}</span>}
        {tried && !file && !err && <span role="alert" className="w-full text-sm text-bahaya">{t('Choose a video first')}</span>}

        {url && (
          <div className="w-full flex flex-row items-start gap-4">
            <video ref={vid} src={url} muted playsInline preload="auto" aria-label={t('Cover preview')} className="w-[120px] aspect-[9/16] shrink-0 rounded-xl object-cover bg-ink" />
            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <span className="w-full text-[13px] font-semibold">{t('Cover frame')}</span>
              <span className="w-full text-xs text-muted">{t('Drag to choose a frame. Preview is cropped to 9:16.')}</span>
              <input type="range" min={0} max={Math.max(0, dur - 0.1)} step={0.1} value={cover} onChange={e => setCover(Number(e.target.value))} aria-label={t('Choose cover frame')} className="w-full accent-hijau" />
              <span className="w-full text-xs text-muted num">{cover.toFixed(1)}s / {dur.toFixed(1)}s</span>
            </div>
          </div>
        )}

        <Field label={t('Title · {count}/80', { count: title.length })} err={titleErr}><input value={title} maxLength={80} onChange={e => setTitle(e.target.value)} className={inputCls(titleErr)} /></Field>
        <Field label={t('Location')}><input value={loc} onChange={e => setLoc(e.target.value)} className={inputCls()} /></Field>
        <Field label={t('Description · {count}/300', { count: desc.length })}><textarea value={desc} maxLength={300} rows={3} onChange={e => setDesc(e.target.value)} className={cx(inputCls(), 'resize-none')} /></Field>
        <Field label={t('Category')}><select value={cat} onChange={e => setCat(e.target.value as CategoryId)} className={inputCls()}>{CATS.map(c => <option key={c.id} value={c.id}>{t(c.name)}</option>)}</select></Field>
        <Field label={t('Hashtags')} hint="e.g. #bridalmakeup #nikah"><input value={tags} onChange={e => setTags(e.target.value)} className={inputCls()} /></Field>
        <Field label={t('Link to package (optional)')}><select value={pkg} onChange={e => setPkg(e.target.value)} className={inputCls()}><option value="">{t('None')}</option>{s.listing.packages.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Button onClick={submit}>{t('Publish')}</Button>
      </div>
    </div>
  );
}
