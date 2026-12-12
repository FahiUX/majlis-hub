import { useState, type ReactNode } from 'react';
import { Bell, CalendarHeart, ChevronRight, Clapperboard, Globe, Heart, LogIn, LogOut, Pencil, RotateCcw, ShieldCheck, Store } from 'lucide-react';
import { useStore, type AppState } from '../../store';
import { nav, swap } from '../../router';
import { REELS, vendorById } from '../../data/mock';
import { Button, Divider, Img, Pill, Sheet, TopBar, cx } from '../../components/ui';
import { clearReviews } from '../vendor/reviews';

const NOTIF: { k: keyof AppState['notif']; label: string }[] = [{ k: 'whatsapp', label: 'WhatsApp' }, { k: 'sms', label: 'SMS' }, { k: 'email', label: 'Email' }, { k: 'push', label: 'Push' }];
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

function Row({ icon, label, onClick, right }: { icon: ReactNode; label: string; onClick?: () => void; right?: ReactNode }) {
  const inner = (
    <>
      <span className="w-10 h-10 shrink-0 rounded-full bg-sunk text-hijau flex items-center justify-center">{icon}</span>
      <span className="flex-1 min-w-0 text-[15px] font-semibold">{label}</span>
      {right ?? (onClick && <ChevronRight className="w-5 h-5 shrink-0 text-muted" />)}
    </>
  );
  return onClick
    ? <button onClick={onClick} className="w-full min-h-11 flex flex-row items-center gap-3 text-left">{inner}</button>
    : <div className="w-full flex flex-row items-center gap-3">{inner}</div>;
}

const fieldCls = (err: string) => cx('w-full px-3.5 py-3.5 leading-5 rounded-[10px] bg-surface field', err ? '!border-bahaya' : '');
function Field({ label, err, children }: { label: string; err: string; children: ReactNode }) {
  const id = 'err-' + (label === 'Name' ? 'nama' : 'emel');
  return (
    // error sits outside the <label> so it isn't read as part of the field name; linked via aria-describedby
    <div className="w-full flex flex-col gap-1.5">
      <label className="w-full flex flex-col gap-1.5">
        <span className="w-full text-[13px] font-semibold">{label}</span>
        {children}
      </label>
      {err && <span id={id} role="alert" className="w-full text-sm text-bahaya">{err}</span>}
    </div>
  );
}

/** C-6.0 Account: profile, saved vendors, language, notifications, demo reset, log out */
export default function AccountScreen() {
  const { s, set, reset, toast } = useStore();
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(s.userName);
  const [email, setEmail] = useState(s.email);
  const [tried, setTried] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [out, setOut] = useState(false);

  if (!s.authed) return (
    <div className="w-full flex flex-col">
      <TopBar title="Account" fallback="/" />
      <div className="w-full flex flex-col gap-3 p-5">
        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <p className="w-full text-base font-semibold">Sign in to manage your account</p>
          <p className="w-full text-sm text-body">Save vendors, send booking requests and plan your event in one place.</p>
          <div className="w-full flex flex-row gap-3">
            <Button block onClick={() => nav('/masuk?next=%2Fakaun')}><LogIn className="w-4 h-4 shrink-0" />Sign in</Button>
            <Button variant="secondary" block onClick={() => nav('/daftar?next=%2Fakaun')}>Sign up</Button>
          </div>
        </div>
      </div>
    </div>
  );

  const saved = s.saved.map(vendorById).filter(v => v !== undefined);
  const liked = REELS.filter(r => s.liked.includes(r.id));
  const nameErr = tried && !name.trim() ? 'Please enter your name' : '';
  const emailErr = tried && email.trim() !== '' && !validEmail(email) ? 'Invalid email (e.g. name@example.my)' : '';
  const openEdit = () => { setName(s.userName); setEmail(s.email); setTried(false); setEdit(true); };
  const saveProfile = () => {
    setTried(true);
    if (!name.trim() || (email.trim() !== '' && !validEmail(email))) return;
    set(() => ({ userName: name.trim(), email: email.trim() }));
    setEdit(false); toast('Profile updated');
  };
  const logout = () => { set(() => ({ authed: false })); toast('You have logged out'); swap('/'); };
  const doReset = () => { reset(); clearReviews(); setConfirm(false); toast('Demo data reset'); swap('/'); };

  return (
    <div className="w-full flex flex-col">
      <TopBar title="Account" fallback="/" />
      <div className="w-full flex flex-col gap-4 p-5">
        <div className="w-full flex flex-row items-center gap-4 p-5 rounded-2xl bg-surface shadow-card">
          <span className="w-14 h-14 shrink-0 rounded-full bg-hijau text-white text-xl font-bold flex items-center justify-center">{(s.userName.trim()[0] ?? '?').toUpperCase()}</span>
          <div className="flex-1 min-w-0 flex flex-col gap-0.5">
            <span className="w-full text-lg font-semibold">{s.userName}</span>
            <span className="w-full text-sm text-body num">{s.phone}</span>
            <span className="w-full text-sm text-body">{s.email || 'No email'}</span>
          </div>
          <button aria-label="Edit profile" onClick={openEdit} className="w-11 h-11 shrink-0 rounded-full bg-sunk text-hijau flex items-center justify-center"><Pencil className="w-5 h-5 shrink-0" /></button>
        </div>

        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <Row icon={<CalendarHeart className="w-5 h-5 shrink-0" />} label="My bookings" onClick={() => nav('/tempahan')} />
          <Divider />
          <Row icon={<Heart className="w-5 h-5 shrink-0" />} label={`Saved · ${saved.length}`} />
          {saved.length === 0
            ? <p className="w-full text-sm text-muted">Tap the heart icon on any vendor to save them here.</p>
            : saved.map(v => (
              <button key={v.id} onClick={() => nav(`/vendor/${v.id}`)} className="w-full flex flex-row items-center gap-3 text-left">
                <Img src={v.img} cat={v.cat} alt="" className="w-12 h-12 shrink-0 rounded-xl" />
                <span className="flex-1 min-w-0 flex flex-col"><span className="w-full text-sm font-semibold">{v.name}</span><span className="w-full text-xs text-muted">{v.area} · {v.km} km</span></span>
                <ChevronRight className="w-5 h-5 shrink-0 text-muted" />
              </button>
            ))}
          <Divider />
          <Row icon={<Clapperboard className="w-5 h-5 shrink-0" />} label={`Liked videos · ${liked.length}`} />
          {liked.length === 0
            ? <p className="w-full text-sm text-muted">Tap the heart icon or double-tap on Inspiration videos to save them here.</p>
            : <div className="w-full flex flex-row flex-wrap gap-2">
                {liked.map(r => (
                  <button key={r.id} onClick={() => nav(`/inspirasi?v=${r.id}`)} aria-label={`Watch: ${r.title}`} className="w-[88px] shrink-0 flex flex-col gap-1 text-left">
                    <img src={r.poster} alt="" className="w-[88px] h-[132px] rounded-xl object-cover" />
                    <span className="w-full text-xs font-semibold">{r.title}</span>
                  </button>
                ))}
              </div>}
          <Divider />
          <Row icon={<Globe className="w-5 h-5 shrink-0" />} label="Language" right={<span className="w-fit flex flex-row items-center gap-2"><Pill>EN</Pill><Pill tone="muted">BM · coming soon</Pill></span>} />
        </div>

        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <Row icon={<Bell className="w-5 h-5 shrink-0" />} label="Notifications" />
          {NOTIF.map(({ k, label }) => (
            // whole row is the switch: 44px+ target
            <button key={k} role="switch" aria-checked={s.notif[k]} onClick={() => set(p => ({ notif: { ...p.notif, [k]: !p.notif[k] } }))}
              className="w-full min-h-11 flex flex-row items-center gap-3 text-left">
              <span className="flex-1 min-w-0 text-sm">{label}</span>
              <span aria-hidden="true" className={cx('relative w-12 h-7 shrink-0 rounded-full transition-colors', s.notif[k] ? 'bg-hijau' : 'bg-line2')}>
                <span className={cx('absolute top-1 w-5 h-5 rounded-full bg-surface shadow-float transition-[left]', s.notif[k] ? 'left-6' : 'left-1')} />
              </span>
            </button>
          ))}
          {NOTIF.every(({ k }) => !s.notif[k]) && <p role="status" className="w-full text-xs text-amaran">All off. You won't hear about booking replies or payment due dates.</p>}
        </div>

        {/* Wave 2 demo: one login opens all three roles (no backend) */}
        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <span className="w-full text-[13px] font-semibold text-muted">Demo mode</span>
          <Row icon={<LogIn className="w-5 h-5 shrink-0" />} label="Preview Sign In / Sign Up" onClick={() => nav('/masuk')} />
          <Divider />
          <Row icon={<Store className="w-5 h-5 shrink-0" />} label="Open as vendor" onClick={() => nav('/v')} />
          <Divider />
          <Row icon={<ShieldCheck className="w-5 h-5 shrink-0" />} label="Open admin console" onClick={() => nav('/admin')} />
        </div>

        <Button variant="secondary" block onClick={() => setConfirm(true)}><RotateCcw className="w-4 h-4 shrink-0" />Reset demo data</Button>
        <Button variant="danger" block onClick={() => setOut(true)}><LogOut className="w-4 h-4 shrink-0" />Log out</Button>
      </div>

      <Sheet open={edit} onClose={() => setEdit(false)} title="Edit profile"
        footer={<><Button variant="secondary" block onClick={() => setEdit(false)}>Cancel</Button><Button block onClick={saveProfile}>Save</Button></>}>
        <Field label="Name" err={nameErr}><input value={name} onChange={e => setName(e.target.value)} aria-invalid={!!nameErr || undefined} aria-describedby={nameErr ? 'err-nama' : undefined} className={fieldCls(nameErr)} /></Field>
        <Field label="Email (optional)" err={emailErr}><input type="email" value={email} onChange={e => setEmail(e.target.value)} aria-invalid={!!emailErr || undefined} aria-describedby={emailErr ? 'err-emel' : undefined} className={fieldCls(emailErr)} /></Field>
        <div className="w-full flex flex-col gap-1.5">
          <span className="w-full text-[13px] font-semibold">Phone</span>
          <span className="w-full px-3.5 py-3.5 leading-5 rounded-[10px] bg-kertas border border-line text-muted num">{s.phone}</span>
          <span className="w-full text-xs text-muted">To change your number, log out and sign in with the new number. We'll send a code to verify it.</span>
        </div>
      </Sheet>

      <Sheet open={out} onClose={() => setOut(false)} title="Log out?"
        footer={<><Button variant="secondary" block onClick={() => setOut(false)}>Stay</Button><Button variant="danger" block onClick={logout}>Log out</Button></>}>
        <p className="w-full text-sm text-body">Your event, bookings and saved vendors stay safe. Sign in with your phone number to see them again.</p>
      </Sheet>

      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Reset demo?"
        footer={<><Button variant="secondary" block onClick={() => setConfirm(false)}>Cancel</Button><Button variant="danger" block onClick={doReset}>Reset</Button></>}>
        <p className="w-full text-sm text-body">All bookings, RSVPs, savings entries and reviews you created will be cleared and the default sample data will be restored.</p>
      </Sheet>
    </div>
  );
}
