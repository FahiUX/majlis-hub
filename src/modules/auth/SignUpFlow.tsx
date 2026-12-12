import { useState } from 'react';
import { AlertCircle, Check, ChevronLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { cx } from '../../components/ui';
import { FIELD_BOX, PRESS, cleanPhone, validEmail, validPhone } from './authUtils';
import { useT } from '../../prefs';

/** customer sign-up only; vendors register through WEEV for Vendors (/v/daftar) */
export interface SignUpData {
  name: string;
  phone: string;
  email: string;
}

interface Props {
  busy: boolean;
  onExit: () => void;
  onSubmit: (data: SignUpData) => void;
}

export function SignUpFlow({ busy, onExit, onSubmit }: Props) {
  const t = useT();
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [tried1, setTried1] = useState(false);
  const [tried2, setTried2] = useState(false);

  const nameOk = name.trim().length >= 2;
  const phoneOk = validPhone(phone);
  const emailOk = validEmail(email);
  const hasLen = pw.length >= 8;
  const hasUpper = /[A-Z]/.test(pw);
  const hasNum = /\d/.test(pw);
  const pwOk = hasLen;

  const goBack = () => {
    if (step === 1) onExit();
    else setStep(1);
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      setTried1(true);
      if (!nameOk || !phoneOk) return;
      setStep(2);
      return;
    }
    setTried2(true);
    if (!emailOk || !pwOk) return;
    onSubmit({ name: name.trim(), phone: cleanPhone(phone), email: email.trim() });
  };

  return (
    <form onSubmit={handleNext} noValidate className="w-full min-h-full flex flex-col bg-kertas px-5 pt-4 pb-8">
      {/* Top chrome: back + 3-segment progress bar */}
      <div className="w-full flex flex-row items-center gap-3 pb-6">
        <button type="button" aria-label={t('Back')} onClick={goBack}
          className={cx('w-11 h-11 shrink-0 rounded-full bg-surface border border-line flex items-center justify-center text-ink', PRESS)}>
          <ChevronLeft className="w-5 h-5 shrink-0" />
        </button>
        <div className="flex-1 flex flex-row gap-1.5" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={2} aria-label={t('Step {n} of 2', { n: step })}>
          {[1, 2].map(n => (
            <span key={n} className={cx('flex-1 h-1.5 rounded-full transition-colors duration-200', step >= n ? 'bg-hijau' : 'bg-pucuk-200')} />
          ))}
        </div>
        <span className="w-11 shrink-0 text-right text-xs font-bold text-muted tabular-nums">{step} / 2</span>
      </div>

      {/* Step 1: Name & Phone */}
      {step === 1 && (
        <div className="w-full flex-1 flex flex-col gap-6">
          <div className="w-full flex flex-col gap-1.5">
            <h1 className="w-full font-display text-[28px] leading-[1.15] tracking-[-0.02em] font-extrabold text-ink text-balance">
              {t('Nice to meet you.')}
            </h1>
            <p className="w-full text-[15px] leading-[1.5] text-body text-pretty">
              {t("We'll send a quick SMS code to verify your number.")}
            </p>
          </div>

          <div className="w-full flex flex-col gap-4">
            <label className="w-full flex flex-col gap-1.5">
              <span className="w-full text-[13px] font-bold text-ink">{t('Full name')}</span>
              <span className={FIELD_BOX(tried1 && !nameOk)}>
                <input type="text" autoComplete="name" autoFocus value={name} onChange={e => setName(e.target.value)} placeholder={t('e.g. Nurul Aina')}
                  aria-invalid={tried1 && !nameOk ? true : undefined}
                  className="flex-1 min-w-0 text-base leading-5 outline-none bg-transparent text-ink placeholder:text-muted/70" />
                {nameOk && <Check className="w-4 h-4 shrink-0 text-hijau" strokeWidth={2.5} />}
              </span>
              {tried1 && !nameOk && (
                <span role="alert" className="w-full flex flex-row items-center gap-1.5 text-xs font-medium text-bahaya">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />{t('Please enter your full name')}
                </span>
              )}
            </label>

            <label className="w-full flex flex-col gap-1.5">
              <span className="w-full text-[13px] font-bold text-ink">{t('Mobile number')}</span>
              <span className={FIELD_BOX(tried1 && !phoneOk)}>
                <span className="w-fit text-base font-bold text-ink pr-2.5 border-r border-line2 tabular-nums">+60</span>
                <input inputMode="tel" autoComplete="tel-national" value={phone} onChange={e => setPhone(e.target.value)} placeholder="12-345 6789"
                  aria-invalid={tried1 && !phoneOk ? true : undefined}
                  className="flex-1 min-w-0 text-base leading-5 outline-none bg-transparent text-ink tabular-nums placeholder:text-muted/70" />
                {phoneOk && <Check className="w-4 h-4 shrink-0 text-hijau" strokeWidth={2.5} />}
              </span>
              {tried1 && !phoneOk && (
                <span role="alert" className="w-full flex flex-row items-center gap-1.5 text-xs font-medium text-bahaya">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />{t('Enter a valid Malaysian number (e.g. 12-345 6789)')}
                </span>
              )}
            </label>
          </div>
        </div>
      )}

      {/* Step 2: Email, Password with live rule pills */}
      {step === 2 && (
        <div className="w-full flex-1 flex flex-col gap-6">
          <div className="w-full flex flex-col gap-1.5">
            <h1 className="w-full font-display text-[28px] leading-[1.15] tracking-[-0.02em] font-extrabold text-ink text-balance">
              {t('Secure your account')}
            </h1>
            <p className="w-full text-[15px] leading-[1.5] text-body text-pretty">
              {t('Used for booking receipts and payment updates.')}
            </p>
          </div>

          <div className="w-full flex flex-col gap-4">
            <label className="w-full flex flex-col gap-1.5">
              <span className="w-full text-[13px] font-bold text-ink">{t('Email address')}</span>
              <span className={FIELD_BOX(tried2 && !emailOk)}>
                <input type="email" autoComplete="email" autoFocus value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.my"
                  aria-invalid={tried2 && !emailOk ? true : undefined}
                  className="flex-1 min-w-0 text-base leading-5 outline-none bg-transparent text-ink placeholder:text-muted/70" />
                {emailOk && <Check className="w-4 h-4 shrink-0 text-hijau" strokeWidth={2.5} />}
              </span>
              {tried2 && !emailOk && (
                <span role="alert" className="w-full flex flex-row items-center gap-1.5 text-xs font-medium text-bahaya">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />{t('Enter a valid email address')}
                </span>
              )}
            </label>

            <div className="w-full flex flex-col gap-2">
              <label className="w-full flex flex-col gap-1.5">
                <span className="w-full text-[13px] font-bold text-ink">{t('Password')}</span>
                <span className={cx(FIELD_BOX(tried2 && !pwOk), 'py-2')}>
                  <input type={showPw ? 'text' : 'password'} autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} placeholder={t('Create a password')}
                    aria-invalid={tried2 && !pwOk ? true : undefined}
                    className="flex-1 min-w-0 py-1.5 text-base leading-5 outline-none bg-transparent text-ink placeholder:text-muted/70" />
                  <button type="button" onClick={() => setShowPw(v => !v)} aria-label={showPw ? t('Hide password') : t('Show password')}
                    className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-muted hover:text-ink">
                    {showPw ? <EyeOff className="w-5 h-5 shrink-0" /> : <Eye className="w-5 h-5 shrink-0" />}
                  </button>
                </span>
              </label>

              {/* Live checklist pills */}
              <div className="w-full flex flex-row flex-wrap gap-1.5 pt-0.5">
                {([[hasLen, '8+ characters'], [hasUpper, '1 uppercase'], [hasNum, '1 number']] as const).map(([met, label]) => (
                  <span key={label} className={cx('inline-flex flex-row items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors duration-150',
                    met ? 'bg-pucuk-100 text-hijau' : 'bg-line/70 text-muted')}>
                    <Check className="w-3 h-3 shrink-0" strokeWidth={2.5} />{t(label)}
                  </span>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Thumb-zone anchored CTA */}
      <div className="w-full mt-auto flex flex-col gap-3 pt-6">
        <button type="submit" disabled={busy} aria-busy={busy}
          className={cx('w-full inline-flex flex-row items-center justify-center gap-2 py-4 px-5 rounded-[10px] bg-hijau text-white text-base font-bold disabled:bg-sunk disabled:text-muted disabled:cursor-not-allowed', PRESS)}>
          {busy && <Loader2 className="w-4 h-4 shrink-0 animate-spin" />}
          {step < 2 ? t('Continue') : busy ? t('Sending verification…') : t('Create account')}
        </button>
        {step === 1 ? (
          <p className="w-full text-sm text-body text-center">
            {t('Already have an account?')}{' '}
            <button type="button" onClick={onExit} className="relative before:absolute before:-inset-y-3 before:-inset-x-1 font-extrabold text-hijau underline decoration-hijau/40 underline-offset-4">{t('Sign in')}</button>
          </p>
        ) : step === 2 ? (
          <p className="w-full text-xs text-muted text-center leading-[1.4]">
            {t("By creating an account, you agree to WEEV's Terms of Use and Privacy Policy.")}
          </p>
        ) : null}
      </div>
    </form>
  );
}
