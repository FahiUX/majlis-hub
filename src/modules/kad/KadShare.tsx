import { useRef } from 'react';
import { Link, MessageCircle } from 'lucide-react';
import { Sheet, fmtDate } from '../../components/ui';
import { useStore } from '../../store';
import { getKadMeta, inferKadType, kadTypeById } from './KadCard';

export const kadLink = () => location.origin + location.pathname + '#/jemputan';

export function KadShare({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, toast } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const link = kadLink();
  const type = getKadMeta().eventType ?? inferKadType(s.event?.type);
  const text = kadTypeById(type).shareLine(s.invitation, fmtDate(s.invitation.date, true), link);
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast('Link copied'); onClose(); }
    catch { input.current?.select(); toast('Long press to copy link', 'info'); }
  };
  return (
    <Sheet open={open} onClose={onClose} title="Share card">
      <p className="w-full text-sm text-body">Guests can open this link without signing in and submit their RSVP.</p>
      <input ref={input} readOnly value={link} aria-label="Invitation link" className="w-full px-3.5 py-2.5 rounded-[10px] bg-kertas text-sm truncate field" />
      <div className="w-full flex flex-col gap-3">
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"
          className="w-full flex flex-row items-center justify-center gap-2 px-5 py-3.5 leading-5 rounded-[10px] bg-hijau text-white text-[15px] font-semibold">
          <MessageCircle className="w-5 h-5 shrink-0" />Share on WhatsApp
        </a>
        <button onClick={copy} className="w-full flex flex-row items-center justify-center gap-2 px-5 py-3.5 leading-5 rounded-[10px] border border-line2 bg-surface text-[15px] font-semibold">
          <Link className="w-5 h-5 shrink-0" />Copy link
        </button>
      </div>
    </Sheet>
  );
}
