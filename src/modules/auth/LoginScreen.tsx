import { useState } from 'react';
import { AlertCircle, BadgeCheck, Banknote, ChevronLeft, ChevronRight, Eye, EyeOff, Loader2, MessageCircle, Store } from 'lucide-react';
import { useStore } from '../../store';
import { back, nav, swap, useRoute } from '../../router';
import { Button, Sheet, cx } from '../../components/ui';
import { WeevLogo } from '../../components/WeevLogo';
import { AppleMark, FIELD_BOX, GoogleMark, PRESS, cleanPhone, fmtPhone, validEmail, validPhone } from './authUtils';
import { SignUpFlow, type SignUpData } from './SignUpFlow';
import { OtpStep } from './OtpStep';
import { usePrefs } from '../../prefs';
import { SUPPORT, waLink } from '../../support';

export { fmtPhone };

const KNOWN = '127784021';
const WAIT = 600;

const SIGNUP_KEY = 'weev.signup.v1';
const PHONE_KEY = 'weev.loginphone.v1';
const finish = (to: string) => {
  if (((history.state as { d?: number } | null)?.d ?? 0) > 0) {
    window.addEventListener('hashchange', () => { if (location.hash.slice(1) !== to) swap(to); }, { once: true });
    history.back();
  } else swap(to);
};

export default function LoginScreen({ initialTab }: { initialTab?: 'signin' | 'signup' }) {
  const { s: st, set, toast } = useStore();
  const { t, lang, setLang } = usePrefs();
  const r = useRoute();
  const next = r.q.get('next') ?? '/';
  const step = r.q.get('step') === 'otp' ? 'otp' : 'main';

  const [view, setView] = useState<'signin' | 'signup'>(initialTab ?? (r.q.get('tab') === 'signup' ? 'signup' : 'signin'));
  const [mode, setMode] = useState<'phone' | 'email'>('phone');
  // draft survives the language-switch remount (PrefsProvider is keyed on lang)
  const [phone, setPhoneRaw] = useState(() => sessionStorage.getItem(PHONE_KEY) ?? '');
  const setPhone = (v: string) => { setPhoneRaw(v); sessionStorage.setItem(PHONE_KEY, v); };
  const [touched, setTouched] = useState(false);
  const [email, setEmail] = useState(st.email);
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [eTried, setETried] = useState(false);
  // survives the /daftar → /masuk remount (route key changes), else a new account lands in the demo couple's data (R15)
  const [pendingSignup, setPendingRaw] = useState<SignUpData | null>(() => { try { return JSON.parse(sessionStorage.getItem(SIGNUP_KEY) || 'null'); } catch { return null; } });
  const setPendingSignup = (d: SignUpData | null) => { if (d) sessionStorage.setItem(SIGNUP_KEY, JSON.stringify(d)); else sessionStorage.removeItem(SIGNUP_KEY); setPendingRaw(d); };
  const [busy, setBusy] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState(st.email);
  const [resetSent, setResetSent] = useState(false);

  const later = (fn: () => void) => { setBusy(true); window.setTimeout(() => { setBusy(false); fn(); }, WAIT); };

  /** this screen is for customers only; vendors sign in through WEEV for Vendors (/v) */
  const done = (isNew = false) => {
    toast(isNew ? t('Account created! Welcome to WEEV') : t('Welcome back to WEEV'));
    finish(next);
  };

  const sendPhoneOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!validPhone(phone)) return;
    setPendingSignup(null);
    later(() => swap(`/masuk?step=otp&next=${encodeURIComponent(next)}`));
  };

  const handleSignUpSubmit = (data: SignUpData) => {
    setPendingSignup(data);
    setPhone(data.phone);
    later(() => swap(`/masuk?step=otp&tab=signup&next=${encodeURIComponent(next)}`));
  };

  const emailLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setETried(true);
    if (!validEmail(email) || pw.length < 8) return;
    later(() => { set(() => ({ authed: true, email: email.trim() })); done(); });
  };

  const socialLogin = (provider: 'Google' | 'Apple') => {
    later(() => {
      set(() => ({ authed: true }));
      toast(t('Signed in with {provider}', { provider }));
      finish(next);
    });
  };

  const handleVerifyOtp = (code: string, onInvalid: () => void) => {
    later(() => {
      if (code === '000000') { onInvalid(); return; }
      if (pendingSignup) {
        // a new account starts empty: never inherit the demo couple's wedding, bookings or chats (user test: "is this someone else's account?")
        set(p => ({
          authed: true,
          userName: pendingSignup.name,
          phone: fmtPhone(pendingSignup.phone),
          email: pendingSignup.email,
          event: null, bookings: [], saved: [], compare: [], votes: {}, liked: [], savedReels: [], followed: [],
          rsvps: [], tabung: [], chats: {}, recent: [],
          invitation: { ...p.invitation, bride: '', groom: '', parents: '', date: '', venue: '', rsvpClose: '' },
        }));
        setPendingSignup(null);
        done(true);
      } else {
        set(p => ({ authed: true, phone: validPhone(phone) ? fmtPhone(phone) : p.phone }));
        done();
      }
    });
  };

  if (step === 'otp') {
    return (
      <OtpStep
        phone={phone || pendingSignup?.phone || ''}
        isSignUp={!!pendingSignup}
        busy={busy}
        onBack={() => swap(pendingSignup ? `/daftar?next=${encodeURIComponent(next)}` : `/masuk?next=${encodeURIComponent(next)}`)}
        onVerify={handleVerifyOtp}
        onResend={() => toast(t('New SMS code sent'))}
      />
    );
  }

  if (view === 'signup') {
    return <SignUpFlow busy={busy} onExit={() => setView('signin')} onSubmit={handleSignUpSubmit} />;
  }

  const phoneErr = touched && !validPhone(phone);
  const emailErr = eTried && !validEmail(email);
  const pwErr = eTried && pw.length < 8;

  return (
    <div className="w-full min-h-full flex flex-col bg-kertas">
      {/* Mascot hero: approved Tempa (public/brand/weev-tempa.png, byte copy of final/png). Linen only: his outline is aubergine. */}
      <section className="w-full shrink-0 flex flex-col items-center px-4 pt-4 pb-2">
        <div className="w-full flex flex-row items-center justify-between">
          <button type="button" aria-label={t('Back')} onClick={() => back('/')}
            className={cx('w-11 h-11 rounded-full bg-surface shadow-card text-ink flex items-center justify-center', PRESS)}>
            <ChevronLeft className="w-5 h-5 shrink-0" />
          </button>
          <WeevLogo variant="full" size={26} />
          <span className="w-fit flex flex-row items-center">
            <button type="button" onClick={() => setLang(lang === 'ms' ? 'en' : 'ms')} aria-label={lang === 'ms' ? 'Switch to English' : 'Tukar ke Bahasa Melayu'}
              className={cx('min-h-11 min-w-11 px-2 rounded-full text-sm font-bold text-hijau hover:bg-sunk', PRESS)}>
              {lang === 'ms' ? 'EN' : 'BM'}
            </button>
            <button type="button" onClick={() => nav('/')}
              className={cx('min-h-11 px-3 rounded-full text-sm font-bold text-body hover:bg-sunk', PRESS)}>
              {t('Skip')}
            </button>
          </span>
        </div>

        <div className="relative w-full flex flex-col items-center pt-3">
          <span aria-hidden="true" className="absolute top-5 w-[164px] h-[164px] rounded-full bg-emas-50" />
          <WeevLogo variant="mascot" size={176} className="relative" />
        </div>

        <div className="w-full flex flex-col items-center gap-2 pt-3 text-center">
          <h1 className="w-full font-display text-[28px] leading-[34px] font-extrabold text-ink text-balance">
            {t('Every moment, beautifully woven.')}
          </h1>
          <ul className="w-full flex flex-row flex-wrap justify-center gap-2 pt-1 text-[13px] leading-[18px] font-semibold text-ink">
            <li className="flex flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-line"><BadgeCheck className="w-4 h-4 shrink-0 text-emas-teks" />{t('40+ SSM-verified vendors')}</li>
            <li className="flex flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-line"><Banknote className="w-4 h-4 shrink-0 text-emas-teks" />{t('Pay vendors directly')}</li>
          </ul>
        </div>
      </section>

      <div className="w-full flex-1 flex flex-col gap-5 px-5 pt-5 pb-8">
        <div className="w-full flex flex-col gap-1">
          <h2 className="font-display text-xl leading-[1.2] font-extrabold text-ink">{t('Sign in')}</h2>
          <p className="w-full text-[13px] leading-[1.45] text-body">
            {mode === 'phone' ? t("Enter your number and we'll text you a 6-digit code.") : t('Use the email and password on your WEEV account.')}
          </p>
        </div>

        {mode === 'phone' ? (
          <form onSubmit={sendPhoneOtp} noValidate className="w-full flex flex-col gap-3.5">
            <label className="w-full flex flex-col gap-1.5">
              <span className="w-full text-[13px] font-bold text-ink">{t('Mobile number')}</span>
              <span className={FIELD_BOX(phoneErr)}>
                <span className="w-fit text-base font-bold text-ink pr-2.5 border-r border-line2 tabular-nums">+60</span>
                <input inputMode="tel" autoComplete="tel-national" value={phone} onChange={e => setPhone(e.target.value)} onBlur={() => setTouched(true)}
                  placeholder="12-345 6789" aria-invalid={phoneErr || undefined}
                  className="flex-1 min-w-0 text-base leading-5 outline-none bg-transparent text-ink tabular-nums placeholder:text-muted/70" />
              </span>
              {phoneErr && (
                <span role="alert" className="w-full flex flex-row items-center gap-1.5 text-xs font-medium text-bahaya">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />{t('Enter a valid Malaysian number (e.g. 12-345 6789)')}
                </span>
              )}
              {validPhone(phone) && cleanPhone(phone) === KNOWN && (
                <span className="w-full text-xs font-semibold text-hijau">{t("Welcome back! We'll sign you straight into your account.")}</span>
              )}
            </label>

            <button type="submit" disabled={busy} aria-busy={busy}
              className={cx('w-full inline-flex flex-row items-center justify-center gap-2 py-4 px-5 rounded-[10px] bg-hijau text-white text-base font-bold hover:bg-pekat disabled:bg-sunk disabled:text-muted disabled:cursor-not-allowed', PRESS)}>
              {busy && <Loader2 className="w-4 h-4 shrink-0 animate-spin" />}
              {busy ? t('Sending code…') : t('Continue')}
            </button>
          </form>
        ) : (
          <form onSubmit={emailLogin} noValidate className="w-full flex flex-col gap-3.5">
            <label className="w-full flex flex-col gap-1.5">
              <span className="w-full text-[13px] font-bold text-ink">{t('Email')}</span>
              <span className={FIELD_BOX(emailErr)}>
                <input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={t('name@example.my')}
                  aria-invalid={emailErr || undefined}
                  className="flex-1 min-w-0 text-base leading-5 outline-none bg-transparent text-ink placeholder:text-muted/70" />
              </span>
              {emailErr && <span role="alert" className="w-full flex flex-row items-center gap-1.5 text-xs font-medium text-bahaya"><AlertCircle className="w-3.5 h-3.5 shrink-0" />{t('Enter a valid email address')}</span>}
            </label>

            <label className="w-full flex flex-col gap-1.5">
              <span className="w-full flex flex-row items-center justify-between">
                <span className="text-[13px] font-bold text-ink">{t('Password')}</span>
                <button type="button" onClick={() => { setResetEmail(email); setResetSent(false); setForgotOpen(true); }}
                  className="text-xs font-bold text-pink-teks underline decoration-pink-teks/40 underline-offset-4">{t('Forgot?')}</button>
              </span>
              <span className={cx(FIELD_BOX(pwErr), 'py-2')}>
                <input type={showPw ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} placeholder={t('Enter password')}
                  aria-invalid={pwErr || undefined}
                  className="flex-1 min-w-0 py-1.5 text-base leading-5 outline-none bg-transparent text-ink placeholder:text-muted/70" />
                <button type="button" onClick={() => setShowPw(v => !v)} aria-label={showPw ? t('Hide password') : t('Show password')}
                  className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-muted hover:text-ink">
                  {showPw ? <EyeOff className="w-5 h-5 shrink-0" /> : <Eye className="w-5 h-5 shrink-0" />}
                </button>
              </span>
              {pwErr && <span role="alert" className="w-full flex flex-row items-center gap-1.5 text-xs font-medium text-bahaya"><AlertCircle className="w-3.5 h-3.5 shrink-0" />{t('Password must be at least 8 characters')}</span>}
            </label>

            <button type="submit" disabled={busy} aria-busy={busy}
              className={cx('w-full inline-flex flex-row items-center justify-center gap-2 py-4 px-5 rounded-[10px] bg-hijau text-white text-base font-bold hover:bg-pekat disabled:bg-sunk disabled:text-muted disabled:cursor-not-allowed', PRESS)}>
              {busy && <Loader2 className="w-4 h-4 shrink-0 animate-spin" />}
              {busy ? t('Signing in…') : t('Sign in')}
            </button>
          </form>
        )}

        {/* Divider */}
        <div className="w-full flex flex-row items-center gap-3">
          <span className="flex-1 h-px bg-line2" />
          <span className="text-xs font-semibold text-muted">{t('or')}</span>
          <span className="flex-1 h-px bg-line2" />
        </div>

        {/* Thumb-zone one-tap social + alternate method */}
        <div className="w-full flex flex-col gap-2.5">
          <div className="w-full flex flex-row gap-2.5">
            <button type="button" disabled={busy} onClick={() => socialLogin('Apple')}
              className={cx('flex-1 inline-flex flex-row items-center justify-center gap-2 py-3.5 px-4 rounded-[10px] bg-malam text-white text-sm font-bold border border-transparent shadow-[0_2px_8px_rgba(23,10,32,0.16)]', PRESS)}>
              <AppleMark /><span>Apple</span>
            </button>
            <button type="button" disabled={busy} onClick={() => socialLogin('Google')}
              className={cx('flex-1 inline-flex flex-row items-center justify-center gap-2 py-3.5 px-4 rounded-[10px] bg-white text-ink text-sm font-bold border border-line2 shadow-[0_2px_8px_rgba(46,23,65,0.06)]', PRESS)}>
              <GoogleMark /><span>Google</span>
            </button>
          </div>
          <button type="button" onClick={() => setMode(m => (m === 'phone' ? 'email' : 'phone'))}
            className={cx('w-full py-3 rounded-[10px] bg-sunk text-hijau text-sm font-bold hover:bg-line', PRESS)}>
            {mode === 'phone' ? t('Continue with email & password') : t('Continue with phone OTP')}
          </button>
        </div>

        {/* Create account footer */}
        <p className="w-full mt-auto pt-2 text-sm text-body text-center">
          {t('New to WEEV?')}{' '}
          <button type="button" onClick={() => setView('signup')} className="relative before:absolute before:-inset-y-3 before:-inset-x-1 font-extrabold text-hijau underline decoration-hijau/40 underline-offset-4">
            {t('Create an account')}
          </button>
        </p>

        {/* Vendors have their own app (WEEV for Vendors); keep the door small so it never competes with the customer path */}
        <button type="button" onClick={() => nav('/v')}
          className={cx('w-full flex flex-row items-center gap-3 px-4 py-3 rounded-2xl bg-surface shadow-card text-left', PRESS)}>
          <Store className="w-5 h-5 shrink-0 text-muted" />
          <span className="flex-1 min-w-0 flex flex-col">
            <span className="text-sm font-bold text-ink">{t('Are you a vendor?')}</span>
            <span className="text-xs text-muted">{t('Sign in to WEEV for Vendors')}</span>
          </span>
          <ChevronRight className="w-4 h-4 shrink-0 text-muted" />
        </button>

        <a href={waLink(t('Hi WEEV, I need help signing in.'))} target="_blank" rel="noreferrer"
          className="w-full min-h-11 flex flex-row items-center justify-center gap-2 text-sm font-semibold text-body">
          <MessageCircle className="w-4 h-4 shrink-0 text-hijau" />{t('Trouble signing in? WhatsApp us')} · <span className="num">{SUPPORT.whatsappLabel}</span>
        </a>
      </div>

      <Sheet open={forgotOpen} onClose={() => setForgotOpen(false)} title={t('Reset password')}
        footer={resetSent
          ? <Button block onClick={() => setForgotOpen(false)}>{t('Done')}</Button>
          : <><Button variant="secondary" block onClick={() => setForgotOpen(false)}>{t('Cancel')}</Button><Button block onClick={() => { if (!validEmail(resetEmail)) { toast(t('Enter a valid email'), 'info'); return; } setResetSent(true); toast(t('Reset link sent')); }}>{t('Send link')}</Button></>}>
        {resetSent ? (
          <p className="w-full text-[15px] leading-[1.5] text-body">{t('We sent a reset link to {email}. Check your inbox and spam folder.', { email: resetEmail })}</p>
        ) : (
          <label className="w-full flex flex-col gap-1.5">
            <span className="w-full text-[13px] font-bold text-ink">{t('Registered email')}</span>
            <span className={FIELD_BOX(false)}>
              <input type="email" value={resetEmail} onChange={e => setResetEmail(e.target.value)} placeholder="name@example.my"
                className="flex-1 min-w-0 text-base leading-5 outline-none bg-transparent text-ink" />
            </span>
            <span className="w-full text-xs text-muted">{t("We'll email you a secure link to set a new password.")}</span>
          </label>
        )}
      </Sheet>
    </div>
  );
}
