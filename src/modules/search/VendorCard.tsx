import { Check, Heart, Star } from 'lucide-react';
import { useStore, toggle } from '../../store';
import { nav } from '../../router';
import { Img, PRESS, Pill, Stars, VerifiedBadge, cx, rm } from '../../components/ui';
import { catById, fromPrice, vendorById } from '../../data/mock';
import type { Vendor } from '../../data/types';
import { useT } from '../../prefs';

/** heart toggles the shortlist; guests go to login first */
export function HeartButton({ id, className }: { id: number; className?: string }) {
  const { s, set, toast } = useStore();
  const t = useT();
  const on = s.saved.includes(id);
  return (
    <button
      aria-label={on ? t('Remove from saved') : t('Save vendor')} aria-pressed={on}
      onClick={e => {
        e.stopPropagation();
        // guest: log in first, then come back here and finish the save (?save=<id>)
        if (!s.authed) { const here = location.hash.slice(1) || '/'; return nav('/masuk?next=' + encodeURIComponent(here + (here.includes('?') ? '&' : '?') + 'save=' + id)); }
        set(p => ({ saved: toggle(p.saved, id) }));
        toast(on ? t('Removed from saved') : t('Saved to shortlist'));
      }}
      className={cx('w-11 h-11 shrink-0 flex items-center justify-center pointer-events-auto', className)}
    >
      <span className="w-9 h-9 shrink-0 rounded-full bg-white/95 shadow-float flex items-center justify-center">
        <Heart className={cx('w-[18px] h-[18px] shrink-0', on ? 'fill-pink text-pink' : 'text-ink')} />
      </span>
    </button>
  );
}

/** compare checkbox: same category only, max 3 */
export function CompareCheck({ v }: { v: Vendor }) {
  const { s, set, toast } = useStore();
  const t = useT();
  const on = s.compare.includes(v.id);
  const other = s.compare.length > 0 && !on && vendorById(s.compare[0])?.cat !== v.cat;
  return (
    <button
      role="checkbox" aria-checked={on} aria-disabled={other || undefined} aria-label={t('Compare {name}', { name: v.name })}
      onClick={e => {
        e.stopPropagation();
        if (other) return toast(t('You can only compare vendors in the same category'), 'info');
        if (!on && s.compare.length >= 3) return toast(t('Maximum 3 vendors to compare'), 'info');
        set(p => ({ compare: toggle(p.compare, v.id) }));
      }}
      className={cx('w-fit shrink-0 flex flex-row items-center gap-2 py-3 text-sm font-medium', other ? 'text-muted' : 'text-body')}
    >
      <span className={cx('w-5 h-5 shrink-0 rounded-full flex items-center justify-center', on ? 'bg-hijau text-white' : other ? 'bg-sunk border-[1.5px] border-line2' : 'bg-surface border-[1.5px] border-line-input')}>
        {on && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={3} />}
      </span>
      {t('Compare')}
    </button>
  );
}

/** full-width result card: frameless photo 4:3 with ONE overlay (verified pill + heart) */
export default function VendorCard({ v, compare = true }: { v: Vendor; compare?: boolean }) {
  const t = useT();
  return (
    <article className="w-full flex flex-col gap-3">
      <div className="relative w-full aspect-[4/3] shrink-0 rounded-2xl overflow-hidden bg-skeleton">
        <button onClick={() => nav('/vendor/' + v.id)} className="group w-full h-full block" aria-label={t('View {name}', { name: v.name })}>
          <Img src={v.img} cat={v.cat} alt={v.name} className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]" />
        </button>
        <div className="absolute inset-0 p-2.5 flex flex-row items-start justify-between pointer-events-none">
          <span className="w-fit flex flex-row flex-wrap gap-1.5"><VerifiedBadge v={v} onPhoto />{v.isNew && <Pill tone="white">{t('New')}</Pill>}</span>
          <HeartButton id={v.id} className="-mt-1 -mr-1" />
        </div>
      </div>
      <div className="w-full flex flex-col gap-1">
        <div className="w-full flex flex-row items-center gap-2">
          <button onClick={() => nav('/vendor/' + v.id)} className="flex-1 min-w-0 py-2.5 -my-2.5 text-left font-display text-base leading-6 font-bold text-ink truncate">{v.name}</button>
          <span className="w-fit shrink-0 flex flex-row items-center gap-1.5 text-sm font-semibold text-ink num"><Stars n={v.rating} size={12} />{v.rating.toFixed(1)}</span>
        </div>
        <p className="w-full text-[13px] text-muted">{t(catById(v.cat).name)} · {v.area} · {v.km} km · {t('{n} reviews', { n: v.reviews })}</p>
        <div className="w-full flex flex-row items-center gap-2">
          <p className="flex-1 min-w-0 text-[15px] text-ink"><span className="text-muted text-[13px]">{t('from')} </span><b className="font-bold text-base num">{rm(fromPrice(v))}</b></p>
          {compare && <CompareCheck v={v} />}
        </div>
      </div>
    </article>
  );
}

/** small frameless photo card for horizontal strips on Home */
export function MiniVendorCard({ v }: { v: Vendor }) {
  const t = useT();
  return (
    <button onClick={() => nav('/vendor/' + v.id)} className={cx('w-[180px] shrink-0 flex flex-col gap-2 text-left', PRESS)}>
      <span className="relative w-full h-[135px] shrink-0 rounded-2xl overflow-hidden bg-skeleton">
        <Img src={v.img} cat={v.cat} alt={v.name} className="w-full h-full" />
        <span className="absolute inset-0 p-2 flex flex-col justify-start pointer-events-none"><VerifiedBadge v={v} onPhoto /></span>
      </span>
      <span className="w-full flex flex-col gap-0.5">
        <span className="w-full text-sm font-bold text-ink truncate">{v.name}</span>
        <span className="w-full text-xs text-muted truncate">{t(catById(v.cat).name)} · {v.km} km</span>
        <span className="w-full flex flex-row items-center gap-1 pt-0.5 text-[13px] text-ink num">
          <span className="text-muted text-xs">{t('from')}</span>
          <b className="font-bold">{rm(fromPrice(v))}</b>
          <span className="text-muted">·</span>
          <Star className="w-3.5 h-3.5 shrink-0 fill-emas text-emas-teks" />
          <span className="font-semibold">{v.rating.toFixed(1)}</span>
        </span>
      </span>
    </button>
  );
}
