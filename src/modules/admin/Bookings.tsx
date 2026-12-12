import { useState } from 'react';
import { Flag, RotateCcw, SearchX } from 'lucide-react';
import { TODAY, useStore } from '../../store';
import { vendorById } from '../../data/mock';
import { Chip, EmptyState, Pill, StatusChip, cx, fmtDate, rm, statusLabel } from '../../components/ui';
import { effective, feeOf } from '../booking/money';
import type { BookingStatus } from '../../data/types';
import { Banner, Btn, Card, Dl, Drawer, PageHead, SearchBox, T, Table } from './kit';
import { allBookings, cancelFlags, feeRevenue, logEntry, timeline } from './logic';

type Row = ReturnType<typeof allBookings>[number] & { st: BookingStatus; vendor: string };

/** A-4.0 booking monitor + fee refund */
export default function Bookings() {
  const { s, set, toast } = useStore();
  const [q, setQ] = useState('');
  const [f, setF] = useState<BookingStatus | ''>('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmRefund, setConfirmRefund] = useState(false);
  const all: Row[] = allBookings(s).map(b => ({ ...b, st: effective(b), vendor: vendorById(b.vendorId)?.name ?? `Vendor ${b.vendorId}` }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = openId ? all.find(x => x.id === openId) ?? null : null;
  const flagged = cancelFlags(all);
  const present = [...new Set(all.map(b => b.st))];
  const ql = q.toLowerCase();
  const rows = all.filter(b => (!f || b.st === f) && (!q || [b.id, b.customer, b.vendor].some(x => x.toLowerCase().includes(ql))));

  const closeDrawer = () => { setOpenId(null); setConfirmRefund(false); };
  const doRefund = (b: Row) => {
    const fee = feeOf(b);
    set(p => ({
      bookings: p.bookings.map(x => (x.id === b.id ? { ...x, fee: { ...feeOf(x), refundedAt: TODAY } } : x)),
      vendorBookings: p.vendorBookings.map(x => (x.id === b.id ? { ...x, fee: { ...feeOf(x), refundedAt: TODAY } } : x)),
      audit: [...p.audit, logEntry('Refunded booking fee', b.id, `${rm(fee.amount)} refunded to ${b.customer}`)],
    }));
    setConfirmRefund(false);
    toast(`Booking fee (${rm(fee.amount)}) refunded for ${b.id}`);
  };

  return (
    <>
      <PageHead title="Bookings" sub={`Monitoring only · Booking-fee revenue (WEEV): ${rm(feeRevenue(all))}`} />
      {flagged.length > 0
        ? <Banner tone="bahaya" icon={<Flag className="w-4 h-4 shrink-0" />}>
            <span className="w-full font-semibold">Flagged vendors: high cancellations</span>
            <span className="w-full">{flagged.map(id => `${vendorById(id)?.name} (${all.filter(b => b.vendorId === id && (b.st === 'cancelled' || b.st === 'declined')).length})`).join(', ')} have 2 or more cancelled/declined bookings.</span>
          </Banner>
        : <p className="w-full text-sm text-muted">No vendors with 2 or more cancelled/declined bookings.</p>}
      <div className="w-full flex flex-col gap-3">
        <SearchBox label="Search ID, customer or vendor" value={q} onChange={setQ} />
        <div role="group" aria-label="Status" className="w-full flex flex-row flex-wrap gap-2">
          <Chip on={!f} onClick={() => setF('')}>All ({all.length})</Chip>
          {present.map(st => <Chip key={st} on={f === st} onClick={() => setF(st)}>{statusLabel(st)} ({all.filter(b => b.st === st).length})</Chip>)}
        </div>
      </div>
      {rows.length === 0 ? <Card><EmptyState icon={<SearchX className="w-6 h-6 shrink-0" />} title="No matching bookings" /></Card> : (
        <Table label="All bookings" rows={rows} k={b => b.id} cols={[
          { h: 'ID', w: 'w-[90px] shrink-0', c: b => <T strong>{b.id}</T> },
          { h: 'Customer', w: 'w-[150px] shrink-0', c: b => <T>{b.customer}</T> },
          { h: 'Vendor', w: 'flex-1 min-w-0', c: b => <>{flagged.includes(b.vendorId) && <Flag className="w-4 h-4 shrink-0 text-bahaya" aria-label="Flagged" />}<T>{b.vendor}</T></> },
          { h: 'Event date', w: 'w-[120px] shrink-0', c: b => <T>{fmtDate(b.date)}</T> },
          { h: 'Total', w: 'w-[100px] shrink-0', c: b => <T>{rm(b.total)}</T> },
          { h: 'Status', w: 'w-[230px] shrink-0', c: b => <StatusChip s={b.st} /> },
          { h: 'Details', w: 'w-[100px] shrink-0', c: b => <Btn v="secondary" onClick={() => { setOpenId(b.id); setConfirmRefund(false); }} aria-label={`Details for ${b.id}`}>View</Btn> },
        ]} />
      )}
      {open && (() => {
        const fee = feeOf(open);
        const canRefund = !!fee.paidAt && !fee.refundedAt;
        const feeLabel = fee.refundedAt
          ? `${rm(fee.amount)} · Refunded ${fmtDate(fee.refundedAt)}`
          : fee.paidAt
            ? `${rm(fee.amount)} · Paid ${fmtDate(fee.paidAt)}`
            : `${rm(fee.amount)} · Unpaid`;
        return (
        <Drawer title={`Booking ${open.id}`} onClose={closeDrawer} footer={canRefund ? (
          confirmRefund ? (
            <div className="w-full flex flex-col gap-3">
              <p className="w-full text-sm text-body">Refund the <b className="text-ink">{rm(fee.amount)}</b> WEEV booking fee to {open.customer}? This is recorded in the audit log.</p>
              <div className="w-full flex flex-row gap-2">
                <Btn v="secondary" onClick={() => setConfirmRefund(false)}>Cancel</Btn>
                <Btn v="danger" onClick={() => doRefund(open)}>Confirm refund</Btn>
              </div>
            </div>
          ) : (
            <Btn v="danger" onClick={() => setConfirmRefund(true)}><RotateCcw className="w-4 h-4 shrink-0" />Refund booking fee ({rm(fee.amount)})</Btn>
          )
        ) : undefined}>
          <div className="w-full flex flex-row items-center gap-2"><StatusChip s={open.st} />{flagged.includes(open.vendorId) && <Pill tone="bahaya"><Flag className="w-3.5 h-3.5 shrink-0" aria-hidden />Flagged vendor</Pill>}</div>
          <Dl rows={[
            ['Customer', open.customer],
            ['Vendor', open.vendor],
            ['Package', vendorById(open.vendorId)?.packages.find(p => p.id === open.packageId)?.name ?? open.packageId],
            ['Event date', fmtDate(open.date, true)],
            ['Package total', rm(open.total)],
            ['Booking fee (WEEV)', feeLabel],
            ['Paid to vendor', rm(open.payments.reduce((t, p) => t + (p.paidAt ? p.amount : 0), 0))],
            ['Note', open.note || '—'],
          ]} />
          {open.payments.length > 0 && (
            <>
              <div className="w-full h-px bg-line shrink-0" />
              <h3 className="w-full text-sm font-semibold">Direct-to-vendor instalments</h3>
              <ul className="w-full flex flex-col gap-2">
                {open.payments.map(p => (
                  <li key={p.label} className="w-full flex flex-row items-center justify-between gap-2 text-sm">
                    <span className="flex-1 min-w-0 flex flex-col">
                      <span className="font-medium">{p.label}</span>
                      <span className="text-xs text-muted">
                        {p.paidAt
                          ? `Paid to vendor (customer marked)${p.vendorConfirmedAt ? ' / vendor confirmed' : ''}`
                          : `Unpaid · due ${fmtDate(p.due)}`}
                      </span>
                    </span>
                    <span className="w-fit font-semibold num">{rm(p.amount)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="w-full h-px bg-line shrink-0" />
          <h3 className="w-full text-sm font-semibold">Audit timeline</h3>
          <ol className="w-full flex flex-col gap-4">
            {timeline(open).map((e, i, arr) => (
              <li key={i} className="w-full flex flex-row items-start gap-3">
                <span className={cx('w-2.5 h-2.5 shrink-0 rounded-full', i === arr.length - 1 ? 'bg-hijau' : 'bg-line2')} aria-hidden />
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="w-full text-sm">{e.text}</span>
                  <span className="w-full text-xs text-muted">{e.at ? fmtDate(e.at) : 'Date not recorded'}</span>
                </div>
              </li>
            ))}
          </ol>
        </Drawer>
        );
      })()}
    </>
  );
}
