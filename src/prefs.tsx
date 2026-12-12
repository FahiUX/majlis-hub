import { createContext, Fragment, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/** App preferences: language (EN/BM) and demo mode. Owns its storage keys (R15). */
export type Lang = 'en' | 'ms';
export const LANG_KEY = 'weev.lang.v1';
export const DEMO_KEY = 'weev.demo.v1';

type Vars = Record<string, string | number>;
type Dict = Record<string, string>;

/** BM dictionaries: one file per module in src/i18n/*.ts, `export default { 'English text': 'Teks BM' }`.
 *  Keys are the exact English string passed to t(). Missing key -> English (never blank). */
const files = import.meta.glob<{ default: Dict }>('./i18n/*.ts', { eager: true });
const MS: Dict = Object.assign({}, ...Object.values(files).map(m => m.default));

/** translate outside React (toasts, helpers). `{name}` placeholders are filled from vars. */
export function tr(lang: Lang, en: string, vars?: Vars): string {
  const s = lang === 'ms' ? MS[en] ?? en : en;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}

/** current language for plain helpers (fmtDate, StatusChip). The app remounts on change, so reads stay fresh. */
let CURRENT: Lang = 'en';
export const getLang = () => CURRENT;
/** translate in the current language, outside hooks */
export const tx = (en: string, vars?: Vars) => tr(CURRENT, en, vars);

type Prefs = {
  lang: Lang; setLang: (l: Lang) => void;
  /** demo helpers (Autofill, Simulate, Demo tip) only render when true */
  demo: boolean; setDemo: (d: boolean) => void;
  t: (en: string, vars?: Vars) => string;
};

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

const Ctx = createContext<Prefs | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(() => (read(LANG_KEY) === 'ms' ? 'ms' : 'en'));
  CURRENT = lang;
  const [demo, setD] = useState<boolean>(() => read(DEMO_KEY) !== '0');
  const setLang = useCallback((l: Lang) => { setL(l); write(LANG_KEY, l); document.documentElement.lang = l; }, []);
  const setDemo = useCallback((d: boolean) => { setD(d); write(DEMO_KEY, d ? '1' : '0'); }, []);
  const t = useCallback((en: string, vars?: Vars) => tr(lang, en, vars), [lang]);
  const v = useMemo(() => ({ lang, setLang, demo, setDemo, t }), [lang, setLang, demo, setDemo, t]);
  // keyed on lang: every screen re-renders in the new language, incl. plain helpers that read getLang()
  return <Ctx.Provider value={v}><Fragment key={lang}>{children}</Fragment></Ctx.Provider>;
}

export function usePrefs(): Prefs {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePrefs outside PrefsProvider');
  return v;
}
export const useT = () => usePrefs().t;
