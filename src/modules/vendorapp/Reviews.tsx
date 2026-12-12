import { useState } from 'react';
import { Flag, Lock, MessageSquareReply, PencilLine } from 'lucide-react';
import { useStore, TODAY } from '../../store';
import { usePrefs } from '../../prefs';
import { vendorById } from '../../data/mock';
import { ME_VENDOR } from '../../data/wave2';
import type { Review } from '../../data/types';
import { useMyReviews } from '../vendor/reviews';
import { Button, EmptyState, Pill, Sheet, Stars, TopBar, cx, fmtDate } from '../../components/ui';
import { inputCls } from './kit';

const REASONS = ['Inaccurate', 'Abusive language', 'Personal information', 'Not my customer', 'Other'];
const keyOf = (r: Review) => `${r.name}|${r.date}`;
/** reply editable for 24h after posting, then locked (V-6.0) */
const editable = (at?: string) => !!at && Date.now() - Date.parse(at) < 864e5;

const BM_MON: Record<string, string> = { May: 'Mei', Aug: 'Ogo', Oct: 'Okt', Dec: 'Dis' };
const fmtReviewDate = (d: string, lang: 'en' | 'ms') =>
  (lang === 'ms' ? d.replace(/\b(May|Aug|Oct|Dec)\b/g, m => BM_MON[m] ?? m) : d);

/** V-6.0 reviews: one public reply per review, report to admin, no delete */
export default function Reviews() {
  const { s, set, toast } = useStore();
  const { lang, t } = usePrefs();
  const v = vendorById(ME_VENDOR)!;
  const mine = useMyReviews(ME_VENDOR);
  const list: Review[] = [...mine.map(r => ({ name: r.name, rating: r.rating, date: fmtDate(r.at.slice(0, 10)), text: r.text })), ...v.sampleReviews.map(r => ({ ...r, date: fmtReviewDate(r.date, lang) }))];
  const [reply, setReply] = useState<Review | null>(null);
  const [report, setReport] = useState<Review | null>(null);
  const [text, setText] = useState('');
  const [why, setWhy] = useState('');
  const [more, setMore] = useState('');
  const [tried, setTried] = useState(false);

  const postReply = () => {
    setTried(true);
    if (!reply || !text.trim()) return;
    const k = keyOf(reply);
    const at = s.listing.replies[k]?.at ?? new Date().toISOString();
    set(p => ({ listing: { ...p.listing, replies: { ...p.listing.replies, [k]: { text: text.trim(), at } } } }));
    toast(t('Reply published'));
    setReply(null);
  };
  const sendReport = () => {
    setTried(true);
    if (!report || !why || (why === 'Other' && !more.trim())) return;
    const r = report;
    set(p => ({
      reviewReports: [...p.reviewReports, { id: `RR-${p.reviewReports.length + 1}-${Date.now() % 1000}`, vendorId: ME_VENDOR, review: r, reason: why === 'Other' ? more.trim() : why, reporter: v.name, at: TODAY, status: 'open' }],
      listing: { ...p.listing, reported: [...p.listing.reported, keyOf(r)] },
    }));
    toast(t('Report sent to admin'));
    setReport(null);
  };

  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Reviews')} fallback="/v/lagi" />
      {list.length === 0 ? (
        <EmptyState pose="sleeping-nest" title={t('No reviews yet')} body={t('Reviews appear after customers mark their event as completed.')} />
      ) : (
        <div className="w-full flex flex-col gap-3 p-5">
          <p className="w-full text-sm text-muted">{t('You can reply once per review. Replies can be edited within 24 hours. Reviews cannot be deleted.')}</p>
          {list.map(r => {
            const k = keyOf(r);
            const mineReply = s.listing.replies[k];
            const replyText = mineReply?.text ?? r.reply;
            const canEdit = mineReply ? editable(mineReply.at) : !replyText;
            const reported = s.listing.reported.includes(k);
            return (
              <article key={k} className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-surface shadow-card">
                <div className="w-full flex flex-row items-center gap-2">
                  <span className="flex-1 min-w-0 flex flex-col"><span className="w-full text-[15px] font-semibold">{r.name}</span><span className="w-full text-xs text-muted">{r.date}</span></span>
                  <Stars n={r.rating} />
                </div>
                <p className="w-full text-sm text-body">{r.text}</p>
                {replyText && (
                  <div className="w-full flex flex-col gap-1 p-3 rounded-xl bg-sunk">
                    <span className="w-full flex flex-row items-center gap-1.5 text-xs font-semibold text-hijau"><MessageSquareReply className="w-3.5 h-3.5 shrink-0" />{t('Your reply')}{!canEdit && <Lock aria-label={t('Locked')} className="w-3.5 h-3.5 shrink-0 text-muted" />}</span>
                    <p className="w-full text-sm text-body">{replyText}</p>
                  </div>
                )}
                {reported && <Pill tone="amaran"><Flag className="w-3.5 h-3.5 shrink-0" />{t('Reported · under admin review')}</Pill>}
                <div className="w-full flex flex-row gap-2">
                  {canEdit && (
                    <Button variant="secondary" block onClick={() => { setReply(r); setText(replyText ?? ''); setTried(false); }}>
                      {replyText ? <><PencilLine className="w-4 h-4 shrink-0" />{t('Edit reply')}</> : <><MessageSquareReply className="w-4 h-4 shrink-0" />{t('Reply')}</>}
                    </Button>
                  )}
                  {!reported && <Button variant="ghost" block={!canEdit} onClick={() => { setReport(r); setWhy(''); setMore(''); setTried(false); }}><Flag className="w-4 h-4 shrink-0" />{t('Report')}</Button>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Sheet open={!!reply} onClose={() => setReply(null)} title={reply && s.listing.replies[keyOf(reply)] ? t('Edit reply') : t('Reply to review')}
        footer={<><Button variant="secondary" block onClick={() => setReply(null)}>{t('Cancel')}</Button><Button block onClick={postReply}>{t('Publish')}</Button></>}>
        {reply && <p className="w-full text-sm text-body">"{reply.text}"</p>}
        <textarea value={text} onChange={e => setText(e.target.value)} rows={4} maxLength={500} aria-label={t('Reply')} placeholder={t('Write a polite public reply')} className={cx(inputCls(tried && !text.trim()), 'resize-none')} />
        <span className="w-full text-xs text-muted num">{t('{count}/500 · Public reply, editable within 24 hours of publishing.', { count: text.length })}</span>
        {tried && !text.trim() && <span role="alert" className="w-full text-sm text-bahaya">{t('Write a reply first')}</span>}
      </Sheet>

      <Sheet open={!!report} onClose={() => setReport(null)} title={t('Report review')}
        footer={<><Button variant="secondary" block onClick={() => setReport(null)}>{t('Cancel')}</Button><Button variant="danger" block onClick={sendReport}>{t('Send report')}</Button></>}>
        <p className="w-full text-sm text-body">{t('An admin will review this report. The review remains visible until a decision is made.')}</p>
        <div role="radiogroup" aria-label={t('Report reason')} className="w-full flex flex-col gap-2">
          {REASONS.map(rs => (
            <label key={rs} className={cx('w-full flex flex-row items-center gap-3 p-4 rounded-xl border cursor-pointer', why === rs ? 'border-2 border-hijau bg-pucuk-50' : 'border-line bg-surface')}>
              <input type="radio" name="rr" checked={why === rs} onChange={() => setWhy(rs)} className="w-5 h-5 shrink-0 accent-hijau" />
              <span className="flex-1 min-w-0 text-sm">{t(rs)}</span>
            </label>
          ))}
        </div>
        {why === 'Other' && <textarea value={more} onChange={e => setMore(e.target.value)} rows={3} aria-label={t('Other reason')} className={cx(inputCls(tried && !more.trim()), 'resize-none')} />}
        {tried && (!why || (why === 'Other' && !more.trim())) && <span role="alert" className="w-full text-sm text-bahaya">{t('Select or enter a reason')}</span>}
      </Sheet>
    </div>
  );
}
