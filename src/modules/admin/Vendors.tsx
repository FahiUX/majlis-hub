import { useState } from 'react';
import { AlertTriangle, Ban, CircleCheckBig, Download, Eye, SearchX, Star } from 'lucide-react';
import { nav } from '../../router';
import { useStore } from '../../store';
import { CATS, VENDORS, catById, vendorById } from '../../data/mock';
import { EmptyState, Img, Pill } from '../../components/ui';
import type { Vendor } from '../../data/types';
import { Banner, Btn, Card, Drawer, IconBtn, PageHead, Reason, SearchBox, Select, T, Table } from './kit';
import { allBookings, downloadCsv, logEntry, upcomingCount } from './logic';

/** id 32 is suspended in the seed data itself (before the audit log existed), so it can't be reinstated here */
const LEGACY = 32;

/** A-3.0 manage vendors */
export default function Vendors() {
  const { s, set, toast } = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [st, setSt] = useState('');
  const [status, setStatus] = useState('');
  const [rating, setRating] = useState('');
  const [target, setTarget] = useState<Vendor | null>(null);
  const [reason, setReason] = useState('');

  const ids = [...new Set([...VENDORS.map(v => v.id), ...s.suspended, LEGACY])];
  const all = ids.map(id => vendorById(id)!).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  const bookings = allBookings(s);
  const rows = all.filter(v => (!q || v.name.toLowerCase().includes(q.toLowerCase()))
    && (!cat || v.cat === cat) && (!st || v.state === st)
    && (!status || (status === 'digantung') === !!v.suspended)
    && (!rating || (rating === 'low' ? v.rating < 4 : v.rating >= Number(rating))));
  const states = [...new Set(all.map(v => v.state))];
  const upcoming = target ? upcomingCount(target.id, bookings) : 0;

  const suspend = () => {
    const v = target!, why = reason.trim();
    set(p => ({ suspended: [...p.suspended, v.id], audit: [...p.audit, logEntry('Suspend', v.name, upcoming ? `${why} (${upcoming} customers notified)` : why)] }));
    toast(upcoming ? `${v.name} suspended · ${upcoming} customers notified` : `${v.name} suspended`);
    setTarget(null);
  };
  const reinstate = (v: Vendor) => {
    set(p => ({ suspended: p.suspended.filter(x => x !== v.id), audit: [...p.audit, logEntry('Reinstate', v.name)] }));
    toast(`${v.name} reinstated`);
  };
  const exportCsv = () => downloadCsv(`vendors-${new Date().toISOString().slice(0, 10)}.csv`, [
    ['ID', 'Name', 'Category', 'Area', 'State', 'Rating', 'Reviews', 'Status', 'Upcoming bookings'],
    ...rows.map(v => [v.id, v.name, catById(v.cat).name, v.area, v.state, v.rating, v.reviews, v.suspended ? 'Suspended' : 'Active', upcomingCount(v.id, bookings)]),
  ]);

  return (
    <>
      <PageHead title="Vendors" sub={`${all.length} vendors · ${all.filter(v => v.suspended).length} suspended`}
        right={<Btn v="secondary" onClick={exportCsv}><Download className="w-4 h-4 shrink-0" />Export CSV</Btn>} />
      <div className="w-full flex flex-row flex-wrap items-center justify-between gap-3">
        <SearchBox label="Search vendor name" value={q} onChange={setQ} />
        <div className="w-fit flex flex-row flex-wrap gap-2">
          <Select label="Category" value={cat} onChange={setCat} options={[['', 'All categories'], ...CATS.map(c => [c.id, c.name] as [string, string])]} />
          <Select label="State" value={st} onChange={setSt} options={[['', 'All states'], ...states.map(x => [x, x] as [string, string])]} />
          <Select label="Status" value={status} onChange={setStatus} options={[['', 'All statuses'], ['aktif', 'Active'], ['digantung', 'Suspended']]} />
          <Select label="Rating" value={rating} onChange={setRating} options={[['', 'All ratings'], ['4.8', '4.8 and above'], ['4.5', '4.5 and above'], ['low', 'Below 4.0']]} />
        </div>
      </div>
      {rows.length === 0 ? <Card><EmptyState icon={<SearchX className="w-6 h-6 shrink-0" />} title="No matching vendors" body="Try adjusting your search or filters." /></Card> : (
        <Table label="Vendor list" rows={rows} k={v => String(v.id)} cols={[
          { h: 'Vendor', w: 'flex-1 min-w-0', c: v => <><Img src={v.img} cat={v.cat} alt="" className="w-9 h-9 shrink-0 rounded-lg" /><T strong sub={`ID ${v.id}${v.freelancer ? ' · Freelancer' : ''}`}>{v.name}</T></> },
          { h: 'Category', w: 'w-[140px] shrink-0', c: v => <T>{catById(v.cat).name}</T> },
          { h: 'Area', w: 'w-[150px] shrink-0', c: v => <T sub={v.state}>{v.area}</T> },
          { h: 'Rating', w: 'w-[96px] shrink-0', c: v => <span className="w-fit flex flex-row items-center gap-1 num"><Star className="w-3.5 h-3.5 shrink-0 fill-ink" aria-hidden />{v.rating.toFixed(1)}</span> },
          { h: 'Status', w: 'w-[120px] shrink-0', c: v => v.suspended
            ? <Pill tone="bahaya"><Ban className="w-3.5 h-3.5 shrink-0" aria-hidden />Suspended</Pill>
            : <Pill tone="hijau"><CircleCheckBig className="w-3.5 h-3.5 shrink-0" aria-hidden />Active</Pill> },
          { h: 'Action', w: 'w-[170px] shrink-0', c: v => <>
            <IconBtn label={`View profile for ${v.name}`} onClick={() => nav(`/vendor/${v.id}`)}><Eye className="w-4 h-4 shrink-0" /></IconBtn>
            {v.suspended
              ? <Btn v="secondary" onClick={() => reinstate(v)} disabled={v.id === LEGACY} title={v.id === LEGACY ? 'Suspended before audit log existed; contact engineering' : undefined}>Reinstate</Btn>
              : <Btn v="danger" onClick={() => { setTarget(v); setReason(''); }}>Suspend</Btn>}
          </> },
        ]} />
      )}
      {target && (
        <Drawer title={`Suspend ${target.name}`} onClose={() => setTarget(null)} footer={<>
          <Btn v="secondary" block onClick={() => setTarget(null)}>Cancel</Btn>
          <Btn v="dangerSolid" block disabled={!reason.trim()} onClick={suspend}>Confirm suspend</Btn>
        </>}>
          <p className="w-full text-sm text-body">The listing will be hidden from search, Inspiration, and Home until reinstated.</p>
          {upcoming > 0 && (
            <Banner tone="amaran" icon={<AlertTriangle className="w-4 h-4 shrink-0" />}>
              <span className="w-full font-semibold">{upcoming} upcoming {upcoming === 1 ? 'booking' : 'bookings'} (accepted, deposit due, or confirmed)</span>
              <span className="w-full">Customers will be notified.</span>
            </Banner>
          )}
          <Reason label="Suspension reason (required)" value={reason} onChange={setReason} hint="Recorded in the audit log." />
        </Drawer>
      )}
    </>
  );
}
