import { useEffect, useState } from 'react';
import { AlertCircle, Check, Star } from 'lucide-react';
import { useStore, TODAY } from '../../store';
import type { Booking, Vendor } from '../../data/types';
import { Button, Img, Sheet, cx } from '../../components/ui';
import { usePrefs } from '../../prefs';
import { saveReview, type UserReview } from '../vendor/reviews';

const MIN = 20;
const LABELS = ['Very poor', 'Below average', 'Average', 'Good', 'Excellent'];

/** C-5.0: only a Completed booking can be reviewed; editable for 7 days */
export default function ReviewSheet({ b, v, existing, open, onClose }: { b: Booking; v: Vendor; existing?: UserReview; open: boolean; onClose: () => void }) {
  const { s, set, toast } = useStore();
  const { t, demo } = usePrefs();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  useEffect(() => {
    if (!open) return;
    setRating(existing?.rating ?? 0); setText(existing?.text ?? ''); setPhotos(existing?.photos ?? []); setTried(false);
  }, [open, existing]);

  const short = text.trim().length < MIN;
  const submit = () => {
    setTried(true);
    if (!rating || short) return;
    saveReview({ bookingId: b.id, vendorId: v.id, name: s.userName, rating, text: text.trim(), photos, at: existing?.at ?? TODAY });
    set(p => ({ bookings: p.bookings.map(x => (x.id === b.id ? { ...x, status: 'reviewed' } : x)) }));
    toast(existing ? t('Review updated') : t('Thank you! Your review is now live'));
    onClose();
  };
  const togglePhoto = (g: string) => setPhotos(p => (p.includes(g) ? p.filter(x => x !== g) : p.length < 5 ? [...p, g] : p));

  return (
    <Sheet open={open} onClose={onClose} title={existing ? t('Edit review') : t('Review {vendor}', { vendor: v.name })}
      footer={<Button block onClick={submit}>{existing ? t('Save changes') : t('Submit review')}</Button>}>
      <div className="w-full flex flex-col gap-2">
        <span id="rate-l" className="w-full text-[13px] font-semibold">{t('Your rating')}</span>
        <div role="radiogroup" aria-labelledby="rate-l" className="w-full flex flex-row items-center gap-1">
          {[1, 2, 3, 4, 5].map(n => (
            <button key={n} role="radio" aria-checked={rating === n} aria-label={t(n === 1 ? '{n} star, {label}' : '{n} stars, {label}', { n, label: t(LABELS[n - 1]) })} onClick={() => setRating(n)}
              className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:bg-sunk">
              <Star className={cx('w-7 h-7 shrink-0', n <= rating ? 'fill-emas text-emas-teks' : 'fill-none text-line-input')} />
            </button>
          ))}
          {rating > 0 && <span className="flex-1 min-w-0 text-sm font-semibold">{t(LABELS[rating - 1])}</span>}
        </div>
        {tried && !rating && <span role="alert" className="w-full flex flex-row items-center gap-1.5 text-sm text-bahaya"><AlertCircle className="w-4 h-4 shrink-0" />{t('Select a star rating')}</span>}
      </div>
      <label className="w-full flex flex-col gap-2">
        <span className="w-full text-[13px] font-semibold">{t('Share your experience')}</span>
        <textarea value={text} onChange={e => setText(e.target.value)} rows={4} aria-invalid={tried && short} aria-describedby="rv-help"
          placeholder={t('e.g., punctual, beautiful work, easy to communicate with')}
          className={cx('w-full px-3.5 py-3 bg-surface rounded-[10px] text-[15px] resize-none field', tried && short ? '!border-bahaya' : '')} />
      </label>
      <span id="rv-help" className={cx('w-full text-xs', tried && short ? 'text-bahaya' : 'text-muted')}>
        {tried && short ? t('Write at least {min} characters ({count}/{min})', { min: MIN, count: text.trim().length }) : t('Minimum {min} characters · {count}', { min: MIN, count: text.trim().length })}
      </span>
      <div className="w-full flex flex-col gap-2">
        <span className="w-full text-[13px] font-semibold">{t('Add photos (optional, max 5)')}</span>
        <div className="w-full flex flex-row flex-wrap gap-2">
          {[...new Set(v.gallery)].map((g, i) => {
            const on = photos.includes(g);
            return (
              <button key={g} aria-pressed={on} aria-label={t('Photo {n}', { n: i + 1 })} onClick={() => togglePhoto(g)} className={cx('relative w-16 h-16 shrink-0 rounded-xl overflow-hidden', on ? 'ring-2 ring-hijau' : 'ring-1 ring-line')}>
                <Img src={g} cat={v.cat} alt="" className="w-full h-full" />
                {on && <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-hijau text-white flex items-center justify-center"><Check className="w-3.5 h-3.5 shrink-0" /></span>}
              </button>
            );
          })}
        </div>
        <span className="w-full text-xs text-muted">{demo && t('Demo: pick from your event photos.') + ' '}{t('You can edit your review within 7 days.')}</span>
      </div>
    </Sheet>
  );
}
