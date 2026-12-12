import { useState } from 'react';
import { Check, CircleCheckBig } from 'lucide-react';
import { useStore } from '../../store';
import { nav, useRoute } from '../../router';
import { Button, EmptyState, Img, PageTitle, Pill, Stars, VerifiedBadge, cx, rm } from '../../components/ui';
import { catById, fromPrice, vendorById } from '../../data/mock';
import { verdicts } from './compareRows';
import { WeevLogo } from '../../components/WeevLogo';
import { useT } from '../../prefs';

/** no-login vote page opened from the shared WhatsApp link (spec C-1.5) */
export default function CompareShare() {
  const { q } = useRoute();
  const { s, set } = useStore();
  const t = useT();
  const vs = (q.get('ids') ?? '').split(',').map(Number).map(vendorById).filter(v => v !== undefined);
  const [name, setName] = useState('');
  const [err, setErr] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  if (vs.length < 2) return <EmptyState pose="head-scratch" title={t('Invalid voting link')} body={t('Ask the couple to share the comparison link again.')} action={<Button onClick={() => nav('/')}>{t('Go to WEEV')}</Button>} />;

  const verdict = verdicts(vs, s.event);
  const count = (id: number) => Object.values(s.votes).filter(v => v === id).length;
  const vote = (id: number) => {
    const n = name.trim();
    if (!n) { setErr(true); return; }
    set(p => ({ votes: { ...p.votes, [n]: id } })); // same name voting again: last vote wins
    setDone(id);
  };

  return (
    <div className="w-full flex flex-col">
      <header className="w-full flex flex-col gap-2 p-5 bg-sunk border-b border-line">
        <span className="w-fit flex flex-row items-center gap-2">
          <WeevLogo size={26} variant="full" />
        </span>
        <PageTitle>{t('{name} wants your opinion', { name: s.userName })}</PageTitle>
        <p className="w-full text-sm text-body">{t('Choose {cat} for {event}. No login required.', { cat: t(catById(vs[0].cat).name), event: s.event?.name ?? t('the event') })}</p>
      </header>

      <div className="w-full flex flex-col gap-4 p-4">
        {done ? (
          <div className="w-full flex flex-col items-center gap-2 p-5 rounded-2xl bg-surface shadow-card text-center">
            <CircleCheckBig className="w-10 h-10 shrink-0 text-hijau" />
            <p className="w-full text-base font-semibold">{t('Thank you, {name}!', { name: name.trim() })}</p>
            <p className="w-full text-sm text-body">{t('Your vote for {vendor} has been sent to {name}.', { vendor: vendorById(done)?.name ?? '', name: s.userName })}</p>
            <Button variant="ghost" onClick={() => setDone(null)}>{t('Change vote')}</Button>
          </div>
        ) : (
          <label className="w-full flex flex-col gap-1.5">
            <span className="w-full text-[13px] font-semibold">{t('Your name')}</span>
            <input value={name} onChange={e => { setName(e.target.value); setErr(false); }} placeholder={t('e.g. Hakim')} aria-invalid={err}
              className={cx('w-full px-3.5 py-3.5 leading-5 rounded-[10px] bg-surface field', err && '!border-bahaya')} />
            {err && <span className="w-full text-xs text-bahaya">{t('Enter your name first so {name} knows who voted.', { name: s.userName })}</span>}
          </label>
        )}

        {vs.map(v => (
          <article key={v.id} className={cx('w-full flex flex-col gap-3 p-3 rounded-2xl bg-surface shadow-card', done === v.id && 'ring-2 ring-hijau')}>
            <Img src={v.img} cat={v.cat} alt={v.name} className="w-full aspect-[4/3] rounded-xl" />
            <div className="w-full flex flex-row items-center gap-2">
              <span className="flex-1 min-w-0 text-base font-semibold">{v.name}</span>
              <VerifiedBadge v={v} />
            </div>
            <div className="w-full flex flex-row items-center gap-2 text-sm">
              <Stars n={v.rating} size={12} /><span className="flex-1 min-w-0 num">{v.rating.toFixed(1)} · {t('{n} reviews', { n: v.reviews })} · {t('from')} <b>{rm(fromPrice(v))}</b></span>
            </div>
            {verdict[v.id].length > 0 && <div className="w-full flex flex-row flex-wrap gap-1.5">{verdict[v.id].map(x => <Pill key={x} tone={x === 'Top rated' ? 'emas' : 'hijau'}>{t(x)}</Pill>)}</div>}
            <div className="w-full flex flex-row items-center gap-3">
              <span className="flex-1 min-w-0 text-sm text-muted num">{t(count(v.id) === 1 ? '{n} vote' : '{n} votes', { n: count(v.id) })}</span>
              <Button variant={done === v.id ? 'secondary' : 'primary'} onClick={() => vote(v.id)}>{done === v.id ? <><Check className="w-4 h-4 shrink-0" />{t('Voted')}</> : t('Vote for this')}</Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
