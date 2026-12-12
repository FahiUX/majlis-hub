import { ChevronRight, ShieldCheck } from 'lucide-react';
import { useStore } from '../../store';
import { useT } from '../../prefs';
import { nav } from '../../router';
import { catById, vendorById } from '../../data/mock';
import { Button, EmptyState, Img, PageTitle } from '../../components/ui';
import { preview } from './media';

export default function MessagesScreen() {
  const { s } = useStore();
  const t = useT();

  if (!s.authed) {
    return (
      <div className="w-full flex flex-col gap-4 p-4">
        <header className="w-full flex flex-col gap-1 pt-1">
          <PageTitle>{t('Messages')}</PageTitle>
        </header>
        <EmptyState
          pose="chat-bubble"
          title={t('Log in to view your messages')}
          body={t('Sign in to message vendors and keep your quotes in one place.')}
          action={<Button onClick={() => nav('/masuk?next=' + encodeURIComponent('/mesej'))}>{t('Log in')}</Button>}
        />
      </div>
    );
  }

  const threads = Object.entries(s.chats)
    .map(([id, msgs]) => ({ v: vendorById(Number(id)), last: msgs[msgs.length - 1] }))
    .filter(x => x.v && x.last)
    .sort((a, b) => (b.last.at ?? b.last.time).localeCompare(a.last.at ?? a.last.time));

  return (
    <div className="w-full flex flex-col gap-4 p-4">
      <header className="w-full flex flex-col gap-1 pt-1">
        <PageTitle>{t('Messages')}</PageTitle>
        <p className="w-full flex flex-row items-center gap-1.5 text-[13px] text-muted">
          <ShieldCheck className="w-4 h-4 shrink-0 text-hijau" />
          {t('Vendor phone numbers unlock once they accept your booking.')}
        </p>
      </header>

      {threads.length === 0 ? (
        <EmptyState
          pose="chat-bubble"
          title={t('No messages yet')}
          body={t('Ask vendors about packages or dates. Your conversations will appear here.')}
          action={<Button onClick={() => nav('/cari')}>{t('Find vendors')}</Button>}
        />
      ) : (
        <div className="w-full flex flex-col rounded-2xl bg-surface shadow-card divide-y divide-line overflow-hidden">
          {threads.map(({ v, last }) => v && last && (
            <button
              key={v.id}
              onClick={() => nav(`/mesej/${v.id}`)}
              className="w-full flex flex-row items-center gap-3 p-3.5 text-left hover:bg-sunk/60 active:bg-sunk transition-colors"
            >
              <Img src={v.img} cat={v.cat} alt="" className="w-12 h-12 shrink-0 rounded-full ring-1 ring-line" />
              <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                <div className="w-full flex flex-row items-center gap-2">
                  <span className="flex-1 min-w-0 font-display text-[15px] leading-5 font-bold text-ink truncate">{v.name}</span>
                  <span className="w-fit shrink-0 text-xs font-medium text-muted num">{last.time}</span>
                </div>
                <span className="w-full text-sm text-body line-clamp-1">{`${last.me ? t('You: ') : ''}${preview(last)}`}</span>
                <span className="w-fit mt-0.5 px-2 py-0.5 rounded-full bg-sunk text-[11px] font-semibold text-muted">
                  {t(catById(v.cat).name)}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 shrink-0 text-muted" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
