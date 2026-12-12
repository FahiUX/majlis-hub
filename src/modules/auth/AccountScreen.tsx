import { useEffect, useState, type ReactNode } from 'react';
import { Bell, Building2, CalendarHeart, ChevronRight, Clapperboard, FlaskConical, Globe, Heart, LogIn, LogOut, Mail, MessageCircle, Pencil, RotateCcw, ShieldCheck, Store } from 'lucide-react';
import { useStore, type AppState } from '../../store';
import { nav, swap, useRoute } from '../../router';
import { REELS, vendorById } from '../../data/mock';
import { Button, Divider, Img, Sheet, TopBar, cx } from '../../components/ui';
import { clearReviews } from '../vendor/reviews';
import { usePrefs, type Lang } from '../../prefs';
import { SUPPORT, waLink } from '../../support';

const NOTIF: { k: keyof AppState['notif']; label: string }[] = [{ k: 'whatsapp', label: 'WhatsApp' }, { k: 'sms', label: 'SMS' }, { k: 'email', label: 'Email' }, { k: 'push', label: 'Push' }];
const LANGS: { k: Lang; label: string }[] = [{ k: 'en', label: 'English' }, { k: 'ms', label: 'Bahasa Melayu' }];

/** whole row is the switch: 44px+ target */
function Switch({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={onToggle} className="w-full min-h-11 flex flex-row items-center gap-3 text-left">
      <span className="flex-1 min-w-0 text-sm">{label}</span>
      <span aria-hidden="true" className={cx('relative w-12 h-7 shrink-0 rounded-full transition-colors', on ? 'bg-hijau' : 'bg-line2')}>
        <span className={cx('absolute top-1 w-5 h-5 rounded-full bg-surface shadow-float transition-[left]', on ? 'left-6' : 'left-1')} />
      </span>
    </button>
  );
}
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
function Field({ id, label, err, children }: { id: string; label: string; err: string; children: ReactNode }) {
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
  const { t, lang, setLang, demo, setDemo } = usePrefs();
  const { q } = useRoute();
  // demo card is hidden for real-user tests; #/akaun?demo=1 brings it back
  useEffect(() => { if (q.get('demo') === '1' && !demo) setDemo(true); }, [q, demo, setDemo]);
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(s.userName);
  const [email, setEmail] = useState(s.email);
  const [tried, setTried] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [out, setOut] = useState(false);

  if (!s.authed) return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Account')} fallback="/" />
      <div className="w-full flex flex-col gap-3 p-5">
        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <p className="w-full text-base font-semibold">{t('Sign in to manage your account')}</p>
          <p className="w-full text-sm text-body">{t('Save vendors, send booking requests and plan your event in one place.')}</p>
          <div className="w-full flex flex-row gap-3">
            <Button block onClick={() => nav('/masuk?next=%2Fakaun')}><LogIn className="w-4 h-4 shrink-0" />{t('Sign in')}</Button>
            <Button variant="secondary" block onClick={() => nav('/daftar?next=%2Fakaun')}>{t('Sign up')}</Button>
          </div>
        </div>
      </div>
    </div>
  );

  const saved = s.saved.map(vendorById).filter(v => v !== undefined);
  const liked = REELS.filter(r => s.liked.includes(r.id));
  const nameErr = tried && !name.trim() ? t('Please enter your name') : '';
  const emailErr = tried && email.trim() !== '' && !validEmail(email) ? t('Invalid email (e.g. name@example.my)') : '';
  const openEdit = () => { setName(s.userName); setEmail(s.email); setTried(false); setEdit(true); };
  const saveProfile = () => {
    setTried(true);
    if (!name.trim() || (email.trim() !== '' && !validEmail(email))) return;
    set(() => ({ userName: name.trim(), email: email.trim() }));
    setEdit(false); toast(t('Profile updated'));
  };
  const logout = () => { set(() => ({ authed: false })); toast(t('You have logged out')); swap('/'); };
  const doReset = () => { reset(); clearReviews(); setConfirm(false); toast(t('Demo data reset')); swap('/'); };

  return (
    <div className="w-full flex flex-col">
      <TopBar title={t('Account')} fallback="/" />
      <div className="w-full flex flex-col gap-4 p-5">
        <div className="w-full flex flex-row items-center gap-4 p-5 rounded-2xl bg-surface shadow-card">
          <span className="w-14 h-14 shrink-0 rounded-full bg-hijau text-white text-xl font-bold flex items-center justify-center">{(s.userName.trim()[0] ?? '?').toUpperCase()}</span>
          <div className="flex-1 min-w-0 flex flex-col gap-0.5">
            <span className="w-full text-lg font-semibold">{s.userName}</span>
            <span className="w-full text-sm text-body num">{s.phone}</span>
            <span className="w-full text-sm text-body">{s.email || t('No email')}</span>
          </div>
          <button aria-label={t('Edit profile')} onClick={openEdit} className="w-11 h-11 shrink-0 rounded-full bg-sunk text-hijau flex items-center justify-center"><Pencil className="w-5 h-5 shrink-0" /></button>
        </div>

        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <Row icon={<CalendarHeart className="w-5 h-5 shrink-0" />} label={t('My bookings')} onClick={() => nav('/tempahan')} />
          <Divider />
          <Row icon={<Heart className="w-5 h-5 shrink-0" />} label={`${t('Saved')} · ${saved.length}`} />
          {saved.length === 0
            ? <p className="w-full text-sm text-muted">{t('Tap the heart icon on any vendor to save them here.')}</p>
            : saved.map(v => (
              <button key={v.id} onClick={() => nav(`/vendor/${v.id}`)} className="w-full flex flex-row items-center gap-3 text-left">
                <Img src={v.img} cat={v.cat} alt="" className="w-12 h-12 shrink-0 rounded-xl" />
                <span className="flex-1 min-w-0 flex flex-col"><span className="w-full text-sm font-semibold">{v.name}</span><span className="w-full text-xs text-muted">{v.area} · {v.km} km</span></span>
                <ChevronRight className="w-5 h-5 shrink-0 text-muted" />
              </button>
            ))}
          <Divider />
          <Row icon={<Clapperboard className="w-5 h-5 shrink-0" />} label={`${t('Liked videos')} · ${liked.length}`} />
          {liked.length === 0
            ? <p className="w-full text-sm text-muted">{t('Tap the heart icon or double-tap on Inspiration videos to save them here.')}</p>
            : <div className="w-full flex flex-row flex-wrap gap-2">
                {liked.map(r => (
                  <button key={r.id} onClick={() => nav(`/inspirasi?v=${r.id}`)} aria-label={t('Watch: {title}', { title: r.title })} className="w-[88px] shrink-0 flex flex-col gap-1 text-left">
                    <img src={r.poster} alt="" className="w-[88px] h-[132px] rounded-xl object-cover" />
                    <span className="w-full text-xs font-semibold">{r.title}</span>
                  </button>
                ))}
              </div>}
          <Divider />
          <Row icon={<Globe className="w-5 h-5 shrink-0" />} label="Language / Bahasa" right={<span />} />
          <div role="radiogroup" aria-label={t('Language')} className="w-full flex flex-row gap-2">
            {LANGS.map(l => (
              <button key={l.k} role="radio" aria-checked={lang === l.k} onClick={() => setLang(l.k)}
                className={cx('flex-1 min-h-11 px-3 rounded-[10px] text-sm font-semibold border', lang === l.k ? 'bg-pucuk-100 border-hijau text-hijau' : 'bg-surface border-line text-body')}>{l.label}</button>
            ))}
          </div>
        </div>

        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <Row icon={<Bell className="w-5 h-5 shrink-0" />} label={t('Notifications')} />
          {NOTIF.map(({ k, label }) => (
            <Switch key={k} on={s.notif[k]} label={t(label)} onToggle={() => set(p => ({ notif: { ...p.notif, [k]: !p.notif[k] } }))} />
          ))}
          {NOTIF.every(({ k }) => !s.notif[k]) && <p role="status" className="w-full text-xs text-amaran">{t("All off. You won't hear about booking replies or payment due dates.")}</p>}
        </div>

        <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <Row icon={<MessageCircle className="w-5 h-5 shrink-0" />} label={t('Help & support')} right={<span />} />
          <p className="w-full text-sm text-body">{t('Stuck with a booking or a vendor? Our team replies on WhatsApp, {hours}.', { hours: t(SUPPORT.hours) })}</p>
          <a href={waLink(t('Hi WEEV, I need help with my account.'))} target="_blank" rel="noreferrer"
            className="w-full min-h-11 px-4 rounded-[10px] bg-hijau text-white text-sm font-semibold flex flex-row items-center justify-center gap-2">
            <MessageCircle className="w-4 h-4 shrink-0" />{t('WhatsApp WEEV')} · <span className="num">{SUPPORT.whatsappLabel}</span>
          </a>
          <a href={`mailto:${SUPPORT.email}`} className="w-full min-h-11 flex flex-row items-center gap-3 text-sm text-body">
            <Mail className="w-5 h-5 shrink-0 text-hijau" />{SUPPORT.email}
          </a>
          <Divider />
          <div className="w-full flex flex-row items-start gap-3">
            <Building2 className="w-5 h-5 shrink-0 text-muted mt-0.5" />
            <p className="flex-1 min-w-0 text-xs text-muted">{SUPPORT.company} · {t('SSM')} <span className="num">{SUPPORT.ssm}</span><br />{SUPPORT.address}</p>
          </div>
        </div>

        {/* Demo mode: one login opens all three roles (no backend). Switch off for real-user tests. */}
        {demo && <div className="w-full flex flex-col gap-3 p-5 rounded-2xl bg-surface shadow-card">
          <Row icon={<FlaskConical className="w-5 h-5 shrink-0" />} label={t('Demo mode')} right={<span />} />
          <Switch on={demo} label={t('Show demo shortcuts (autofill, simulate, role switch)')} onToggle={() => { setDemo(!demo); toast(demo ? t('Demo shortcuts hidden. Open Account with ?demo=1 to bring them back.') : t('Demo shortcuts on')); }} />
          <Divider />
            <Row icon={<LogIn className="w-5 h-5 shrink-0" />} label={t('Preview Sign In / Sign Up')} onClick={() => nav('/masuk')} />
            <Divider />
            <Row icon={<Store className="w-5 h-5 shrink-0" />} label={t('Open as vendor')} onClick={() => nav('/v')} />
            <Divider />
            <Row icon={<ShieldCheck className="w-5 h-5 shrink-0" />} label={t('Open admin console')} onClick={() => nav('/admin')} />
        </div>}

        {demo && <Button variant="secondary" block onClick={() => setConfirm(true)}><RotateCcw className="w-4 h-4 shrink-0" />{t('Reset demo data')}</Button>}
        <Button variant="danger" block onClick={() => setOut(true)}><LogOut className="w-4 h-4 shrink-0" />{t('Log out')}</Button>
      </div>

      <Sheet open={edit} onClose={() => setEdit(false)} title={t('Edit profile')}
        footer={<><Button variant="secondary" block onClick={() => setEdit(false)}>{t('Cancel')}</Button><Button block onClick={saveProfile}>{t('Save')}</Button></>}>
        <Field id="err-nama" label={t('Name')} err={nameErr}><input value={name} onChange={e => setName(e.target.value)} aria-invalid={!!nameErr || undefined} aria-describedby={nameErr ? 'err-nama' : undefined} className={fieldCls(nameErr)} /></Field>
        <Field id="err-emel" label={t('Email (optional)')} err={emailErr}><input type="email" value={email} onChange={e => setEmail(e.target.value)} aria-invalid={!!emailErr || undefined} aria-describedby={emailErr ? 'err-emel' : undefined} className={fieldCls(emailErr)} /></Field>
        <div className="w-full flex flex-col gap-1.5">
          <span className="w-full text-[13px] font-semibold">{t('Phone')}</span>
          <span className="w-full px-3.5 py-3.5 leading-5 rounded-[10px] bg-kertas border border-line text-muted num">{s.phone}</span>
          <span className="w-full text-xs text-muted">{t("To change your number, log out and sign in with the new number. We'll send a code to verify it.")}</span>
        </div>
      </Sheet>

      <Sheet open={out} onClose={() => setOut(false)} title={t('Log out?')}
        footer={<><Button variant="secondary" block onClick={() => setOut(false)}>{t('Stay')}</Button><Button variant="danger" block onClick={logout}>{t('Log out')}</Button></>}>
        <p className="w-full text-sm text-body">{t('Your event, bookings and saved vendors stay safe. Sign in with your phone number to see them again.')}</p>
      </Sheet>

      <Sheet open={confirm} onClose={() => setConfirm(false)} title={t('Reset demo?')}
        footer={<><Button variant="secondary" block onClick={() => setConfirm(false)}>{t('Cancel')}</Button><Button variant="danger" block onClick={doReset}>{t('Reset')}</Button></>}>
        <p className="w-full text-sm text-body">{t('All bookings, RSVPs, savings entries and reviews you created will be cleared and the default sample data will be restored.')}</p>
      </Sheet>
    </div>
  );
}
