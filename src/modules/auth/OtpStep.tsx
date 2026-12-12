import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ChevronLeft, Loader2, Sparkles, ShieldCheck } from 'lucide-react';
import { TempaPose, cx } from '../../components/ui';
import { PRESS, cleanPhone } from './authUtils';
import { usePrefs } from '../../prefs';

interface Props {
  phone: string;
  isSignUp: boolean;
  busy: boolean;
  onBack: () => void;
  onVerify: (code: string, onInvalid: () => void) => void;
  onResend: () => void;
}

export function OtpStep({ phone, isSignUp, busy, onBack, onVerify, onResend }: Props) {
  const { t, demo } = usePrefs();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [err, setErr] = useState(false);
  const [cd, setCd] = useState(60);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    setCd(60);
    const f = window.setTimeout(() => boxes.current[0]?.focus(), 60);
    const iv = window.setInterval(() => setCd(c => Math.max(0, c - 1)), 1000);
    return () => { window.clearTimeout(f); window.clearInterval(iv); };
  }, []);

  const typeDigit = (i: number, val: string) => {
    const digits = val.replace(/\D/g, '');
    if (digits.length > 1) {
      const all = digits.slice(0, 6).split('');
      setCode([...all, ...Array(6 - all.length).fill('')]);
      setErr(false);
      boxes.current[Math.min(all.length, 5)]?.focus();
      return;
    }
    setErr(false);
    setCode(c => c.map((x, j) => (j === i ? digits : x)));
    if (digits && i < 5) boxes.current[i + 1]?.focus();
  };

  const full = code.join('');
  const submit = () => {
    if (full.length < 6 || busy) return;
    onVerify(full, () => setErr(true));
  };

  return (
    <div className="w-full min-h-full flex flex-col bg-kertas px-5 pt-4 pb-8">
      <div className="w-full flex flex-row items-center justify-between pb-4">
        <button type="button" aria-label={t('Back')} onClick={onBack}
          className={cx('w-11 h-11 rounded-full bg-surface border border-line flex items-center justify-center text-ink', PRESS)}>
          <ChevronLeft className="w-5 h-5 shrink-0" />
        </button>
        <span className="text-xs font-bold uppercase tracking-[0.06em] text-muted">{t('SMS Verification')}</span>
        <span className="w-11 h-11 shrink-0" aria-hidden="true" />
      </div>

      <div className="w-full flex-1 flex flex-col gap-6 pt-2">
        <div className="w-full flex flex-col items-start gap-2">
          <TempaPose pose="pointing" size="sm" className="rounded-2xl" />
          <h1 className="w-full font-display text-[26px] leading-[1.15] tracking-[-0.02em] font-extrabold text-ink text-balance">
            {t('Enter your 6-digit code')}
          </h1>
          <p className="w-full text-[15px] leading-[1.5] text-body text-pretty">
            {t('Sent via SMS to {phone}. It can take up to a minute to arrive.', { phone: '+60 ' + (cleanPhone(phone) || '12-345 6789') })}
          </p>
          <p className="w-full flex flex-row items-start gap-2 p-3 rounded-xl bg-sunk text-[13px] leading-5 text-body">
            <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-hijau" />
            <span className="flex-1 min-w-0">{t('This code keeps your account safe. WEEV will never ask for it by phone, WhatsApp or email.')}</span>
          </p>
        </div>

        <div className="w-full flex flex-col gap-3">
          <div className="w-full flex flex-row gap-2" role="group" aria-label={t('6-digit verification code')}>
            {code.map((c, i) => (
              <input key={i} ref={el => { boxes.current[i] = el; }} value={c} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} aria-label={t('Digit {n}', { n: i + 1 })}
                onChange={e => typeDigit(i, e.target.value)}
                onKeyDown={e => { if (e.key === 'Backspace' && !c && i > 0) boxes.current[i - 1]?.focus(); }}
                className={cx(
                  'flex-1 min-w-0 h-14 text-center text-2xl font-extrabold tabular-nums bg-surface border-2 rounded-[10px] outline-none transition-[border-color,box-shadow] duration-150 focus:border-hijau focus:ring-4 focus:ring-pucuk-200/60',
                  err ? 'border-bahaya text-bahaya' : c ? 'border-hijau text-ink' : 'border-line-input text-ink'
                )} />
            ))}
          </div>

          {err && (
            <p role="alert" className="w-full flex flex-row items-center gap-1.5 text-sm font-medium text-bahaya">
              <AlertCircle className="w-4 h-4 shrink-0" />{t('Incorrect code. Please check your SMS and try again.')}
            </p>
          )}
        </div>

        <div className="w-full flex flex-row items-center justify-between pt-1">
          <button type="button" disabled={cd > 0} onClick={() => { setCd(60); onResend(); }}
            className="min-h-11 text-sm font-bold text-hijau disabled:text-muted tabular-nums">
            {cd > 0 ? t('Resend in {s}s', { s: cd }) : t('Resend SMS code')}
          </button>
          {demo && <button type="button" onClick={() => { setCode(['1', '2', '3', '4', '5', '6']); setErr(false); }}
            className={cx('inline-flex flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-sunk text-hijau text-xs font-bold', PRESS)}>
            <Sparkles className="w-3.5 h-3.5 shrink-0" />{t('Autofill 123456')}
          </button>}
        </div>

        {/* Bottom thumb-zone primary CTA */}
        <div className="w-full mt-auto flex flex-col gap-2.5 pt-6">
          <button type="button" onClick={submit} disabled={busy || full.length < 6} aria-busy={busy}
            className={cx('w-full inline-flex flex-row items-center justify-center gap-2 py-4 px-5 rounded-[10px] bg-hijau text-white text-base font-bold disabled:bg-sunk disabled:text-muted disabled:cursor-not-allowed', PRESS)}>
            {busy && <Loader2 className="w-4 h-4 shrink-0 animate-spin" />}
            {busy ? t('Verifying…') : full.length < 6 ? t('Enter the 6-digit code') : isSignUp ? t('Verify & create account') : t('Verify & continue')}
          </button>
          {demo && <p className="w-full text-xs text-muted text-center">{t('Demo tip: any 6 digits work · enter 000000 to test invalid state.')}</p>}
        </div>
      </div>
    </div>
  );
}
