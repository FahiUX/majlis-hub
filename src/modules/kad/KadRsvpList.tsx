import { useState } from 'react';
import { AlertCircle, Download, MessageCircle, Search, Send, Trash2 } from 'lucide-react';
import { Button, Chip, Divider, EmptyState, PRESS, Pill, Sheet, TopBar, cx, fmtDate } from '../../components/ui';
import { useStore } from '../../store';
import { useT } from '../../prefs';
import { KadShare } from './KadShare';

type Filter = 'all' | 'yes' | 'no';
const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

export default function KadRsvpList() {
  const { s, set, toast } = useStore();
  const t = useT();
  const [q, setQ] = useState('');
  const [f, setF] = useState<Filter>('all');
  const [share, setShare] = useState(false);
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  const yes = s.rsvps.filter(r => r.attending);
  const people = yes.reduce((n, r) => n + r.count, 0);
  const no = s.rsvps.length - yes.length;
  const pax = s.event?.pax ?? 0;
  const invited = s.invitation.invited;
  const pending = Math.max(0, invited - s.rsvps.length);
  const setInvited = (n: number) => set(p => ({ invitation: { ...p.invitation, invited: Math.max(0, Math.min(5000, n)) } }));
  const rows = s.rsvps
    .filter(r => (f === 'all' ? true : f === 'yes' ? r.attending : !r.attending))
    .filter(r => r.name.toLowerCase().includes(q.trim().toLowerCase()));
  const wishes = s.rsvps.filter(r => r.message);

  const exportCsv = () => {
    const lines = [[t('Name'), t('Phone'), t('Attendance'), t('Guests'), t('Wishes'), t('Date')], ...s.rsvps.map(r => [r.name, r.phone, r.attending ? t('Attending') : t('Not attending'), r.count, r.message, r.at])];
    const url = URL.createObjectURL(new Blob([lines.map(l => l.map(csvCell).join(',')).join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'rsvp-list.csv'; a.click();
    URL.revokeObjectURL(url);
    toast(t('RSVP list downloaded'));
  };

  if (s.rsvps.length === 0) {
    return (
      <div className="w-full flex flex-col">
        <TopBar title={t('RSVP List')} fallback="/kad" />
        <EmptyState pose="envelope" title={t('No responses yet. Share your card')} body={t('Guests who open your invitation link can RSVP without signing in.')}
          action={<Button onClick={() => setShare(true)}><Send className="w-5 h-5 shrink-0" />{t('Share card')}</Button>} />
        <KadShare open={share} onClose={() => setShare(false)} />
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('RSVP List')} fallback="/kad" right={
        <button aria-label={t('Download CSV')} onClick={exportCsv} className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-hijau hover:bg-sunk"><Download className="w-5 h-5 shrink-0" /></button>
      } />
      <div className="w-full flex flex-col gap-4 p-4">
        <div className="w-full flex flex-row items-stretch gap-3">
          {[[t('Attending'), people, t('guests')], [t('Not attending'), no, t('responses')], [t('Pending'), pending, t('invites')]].map(([l, v, u]) => (
            <div key={String(l)} className="flex-1 min-w-0 flex flex-col gap-1 p-3 rounded-2xl bg-surface shadow-card">
              <span className="w-full text-xs font-semibold text-muted">{l}</span>
              <span className="w-full text-2xl font-bold num">{v}</span>
              <span className="w-full text-xs text-muted">{u}</span>
            </div>
          ))}
        </div>

        <label className="w-full flex flex-row items-center gap-3 text-sm">
          <span className="flex-1 min-w-0 text-body">{t('Invites sent')} <span className="text-muted">· {t('{count} responded', { count: s.rsvps.length })}</span></span>
          <input type="number" inputMode="numeric" min={s.rsvps.length} value={invited} aria-label={t('Number of invites sent')}
            onChange={e => setInvited(Number(e.target.value) || 0)}
            // can't invite fewer people than have already answered; clamp when the field is left (typing stays free)
            onBlur={() => invited < s.rsvps.length && setInvited(s.rsvps.length)}
            className="w-[88px] shrink-0 px-3.5 py-2.5 leading-5 rounded-[10px] bg-surface text-right num field" />
        </label>

        {pax > 0 && people > pax && (
          <p role="alert" className="w-full flex flex-row items-center gap-2 px-4 py-3 rounded-xl bg-amaran-50 text-sm font-medium text-amaran">
            <AlertCircle className="w-5 h-5 shrink-0" /><span className="flex-1 min-w-0">{t('{people} attending exceeds your {pax}-guest plan in My Event. Review your vendor bookings.', { people, pax })}</span>
          </p>
        )}

        <label className="w-full flex flex-row items-center gap-2 px-3.5 py-2.5 rounded-full bg-surface field-within">
          <Search className="w-4 h-4 shrink-0 text-muted" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search guest name')} aria-label={t('Search guest name')} className="flex-1 min-w-0 bg-transparent text-[15px] focus:outline-none" />
        </label>
        <div role="group" aria-label={t('Filter attendance')} className="w-full flex flex-row flex-wrap gap-2 py-1">
          {([['all', t('All')], ['yes', t('Attending')], ['no', t('Not attending')]] as [Filter, string][]).map(([k, l]) => <Chip key={k} className="min-h-11" on={f === k} onClick={() => setF(k)}>{l}</Chip>)}
        </div>

        <section aria-label={t('Guest list')} className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-surface shadow-card">
          {rows.length === 0 ? (
            <p className="w-full py-6 text-center text-sm text-muted">{t('No matching guests.')}</p>
          ) : rows.map((r, i) => (
            <div key={r.id} className="w-full flex flex-col gap-3">
              {i > 0 && <Divider />}
              <div className="w-full flex flex-row items-center gap-3">
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="w-full text-[15px] font-semibold">{r.name}</span>
                  <span className="w-full text-xs text-muted num">{r.phone || t('No phone')} · {fmtDate(r.at)}</span>
                </div>
                {r.attending ? <Pill>{t('Attending')} · {r.count}</Pill> : <Pill tone="muted">{t('Not attending')}</Pill>}
                <button aria-label={t('Remove {name}', { name: r.name })} onClick={() => setRemoving({ id: r.id, name: r.name })} className={cx('w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-muted hover:bg-bahaya-50 hover:text-bahaya', PRESS)}>
                  <Trash2 className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          ))}
        </section>

        <section className="w-full flex flex-col gap-3">
          <h2 className="w-full text-base font-semibold">{t('Guest wishes')}</h2>
          {wishes.length === 0 ? <p className="w-full text-sm text-muted">{t('No wishes yet.')}</p> : wishes.map(r => (
            <div key={r.id} className={cx('w-full flex flex-col gap-1 p-4 rounded-2xl', r.attending ? 'bg-pink-50' : 'bg-surface shadow-card')}>
              <p className="w-full text-sm text-body">“{r.message}”</p>
              <span className={cx('w-full flex flex-row items-center gap-1 text-xs font-semibold', r.attending ? 'text-pink-teks' : 'text-ink')}><MessageCircle className="w-3.5 h-3.5 shrink-0" />{r.name}</span>
            </div>
          ))}
        </section>
        <Button variant="secondary" onClick={() => setShare(true)}><Send className="w-5 h-5 shrink-0" />{t('Share card again')}</Button>
      </div>
      <KadShare open={share} onClose={() => setShare(false)} />
      <Sheet open={!!removing} onClose={() => setRemoving(null)} title={t('Remove RSVP?')} footer={
        <>
          <Button variant="secondary" block onClick={() => setRemoving(null)}>{t('Cancel')}</Button>
          <Button variant="danger" block onClick={() => {
            if (!removing) return;
            set(p => ({ rsvps: p.rsvps.filter(x => x.id !== removing.id) }));
            toast(t("Removed {name}'s RSVP", { name: removing.name }));
            setRemoving(null);
          }}>{t('Remove')}</Button>
        </>
      }>
        <p className="w-full text-sm text-body">{t("Remove {name}'s response from your RSVP list?", { name: removing?.name ?? '' })}</p>
      </Sheet>
    </div>
  );
}
