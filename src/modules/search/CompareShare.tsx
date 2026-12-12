import { useState } from 'react';
import { Check, CircleCheckBig } from 'lucide-react';
import { useStore } from '../../store';
import { nav, useRoute } from '../../router';
import { Button, EmptyState, Img, PageTitle, Pill, Stars, VerifiedBadge, cx, rm } from '../../components/ui';
import { catById, fromPrice, vendorById } from '../../data/mock';
import { verdicts } from './compareRows';
import { WeevLogo } from '../../components/WeevLogo';

/** no-login vote page opened from the shared WhatsApp link (spec C-1.5) */
export default function CompareShare() {
  const { q } = useRoute();
  const { s, set } = useStore();
  const vs = (q.get('ids') ?? '').split(',').map(Number).map(vendorById).filter(v => v !== undefined);
  const [name, setName] = useState('');
  const [err, setErr] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  if (vs.length < 2) return <EmptyState pose="head-scratch" title="Invalid voting link" body="Ask the couple to share the comparison link again." action={<Button onClick={() => nav('/')}>Go to WEEV</Button>} />;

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
        <PageTitle>{s.userName} wants your opinion</PageTitle>
        <p className="w-full text-sm text-body">Choose {catById(vs[0].cat).name} for {s.event?.name ?? 'the event'}. No login required.</p>
      </header>

      <div className="w-full flex flex-col gap-4 p-4">
        {done ? (
          <div className="w-full flex flex-col items-center gap-2 p-5 rounded-2xl bg-surface shadow-card text-center">
            <CircleCheckBig className="w-10 h-10 shrink-0 text-hijau" />
            <p className="w-full text-base font-semibold">Thank you, {name.trim()}!</p>
            <p className="w-full text-sm text-body">Your vote for {vendorById(done)?.name} has been sent to {s.userName}.</p>
            <Button variant="ghost" onClick={() => setDone(null)}>Change vote</Button>
          </div>
        ) : (
          <label className="w-full flex flex-col gap-1.5">
            <span className="w-full text-[13px] font-semibold">Your name</span>
            <input value={name} onChange={e => { setName(e.target.value); setErr(false); }} placeholder="e.g. Hakim" aria-invalid={err}
              className={cx('w-full px-3.5 py-3.5 leading-5 rounded-[10px] bg-surface field', err && '!border-bahaya')} />
            {err && <span className="w-full text-xs text-bahaya">Enter your name first so {s.userName} knows who voted.</span>}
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
              <Stars n={v.rating} size={12} /><span className="flex-1 min-w-0 num">{v.rating.toFixed(1)} · {v.reviews} reviews · from <b>{rm(fromPrice(v))}</b></span>
            </div>
            {verdict[v.id].length > 0 && <div className="w-full flex flex-row flex-wrap gap-1.5">{verdict[v.id].map(t => <Pill key={t} tone={t === 'Top rated' ? 'emas' : 'hijau'}>{t}</Pill>)}</div>}
            <div className="w-full flex flex-row items-center gap-3">
              <span className="flex-1 min-w-0 text-sm text-muted num">{count(v.id)} {count(v.id) === 1 ? 'vote' : 'votes'}</span>
              <Button variant={done === v.id ? 'secondary' : 'primary'} onClick={() => vote(v.id)}>{done === v.id ? <><Check className="w-4 h-4 shrink-0" />Voted</> : 'Vote for this'}</Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
