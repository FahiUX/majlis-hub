import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { CHATS, applyOverlay, vendorById } from './data/mock';
import { loadReviews } from './modules/vendor/reviews';
import { APPLICATIONS, AUDIT, CONTENT_REPORTS, ME_VENDOR, REVIEW_REPORTS, VENDOR_BOOKINGS, VENDOR_VIDEOS } from './data/wave2';
import type { Application, AuditEntry, Booking, CategoryId, ChatMsg, ContentReport, Invitation, ListingStatus, MajlisEvent, Package, PromoFlyer, ReviewReport, Rsvp, TabungEntry, VendorBooking, VendorReport, VendorSubscription, VendorVideo } from './data/types';

export const TODAY = '2026-11-11';

export interface AppState {
  authed: boolean;
  userName: string;
  phone: string;
  email: string;
  notif: { whatsapp: boolean; sms: boolean; email: boolean; push: boolean };
  event: MajlisEvent | null;
  bookings: Booking[];
  saved: number[];
  compare: number[];
  /** votes on the shared comparison: voter name -> vendor id */
  votes: Record<string, number>;
  liked: number[];
  savedReels: number[];
  followed: number[];
  invitation: Invitation;
  rsvps: Rsvp[];
  tabung: TabungEntry[];
  chats: Record<number, ChatMsg[]>;
  recent: string[];
  /* ---- Wave 2: the demo vendor (ME_VENDOR) ---- */
  vendorBookings: VendorBooking[];
  listing: {
    status: ListingStatus; rejectReason?: string;
    /** edits to name/category/documents wait for re-verification; the live listing stays up meanwhile (V-5.0) */
    pendingReverify?: string;
    about: string; packages: Package[]; capacity: number; blocked: string[];
    templates: string[];
    /** review key `${name}|${date}` -> reply */
    replies: Record<string, { text: string; at: string }>;
    reported: string[];
    /** V-5.0 gallery picks and V-9.0 cancellation policy (vendor app); unset = vendor's mock values */
    gallery?: string[]; cancelPolicy?: string;
    /** 17 Nov team spec: multi-area coverage & fixed out-of-area transport rate (RM) */
    coverageAreas: string[];
    outOfAreaFee: number;
  };
  videos: VendorVideo[];
  /** vendor-side threads with OTHER customers, keyed by booking id. Aina's thread is s.chats[ME_VENDOR] (me = Aina), shared with the customer app */
  vendorChats: Record<string, ChatMsg[]>;
  /* ---- Wave 2: admin ---- */
  applications: Application[];
  suspended: number[];
  reviewReports: ReviewReport[];
  hiddenReviews: string[];
  contentReports: ContentReport[];
  vendorReports: VendorReport[];
  subscription: VendorSubscription;
  promos: PromoFlyer[];
  audit: AuditEntry[];
  featured: number[];
}

const initial: AppState = {
  authed: false, // stakeholders sign in themselves (2026-12-13); any phone + any 6-digit code opens Aina's demo account
  userName: 'Aina',
  phone: '+60 12-778 4021',
  email: 'aina.rahman@contoh.my',
  notif: { whatsapp: true, sms: false, email: true, push: true },
  event: {
    name: "Aina & Hakim's Wedding", type: 'Wedding', date: '2027-02-14', place: 'Shah Alam, Selangor', pax: 500, budget: 40000,
    split: {}, shortlist: {},
    cats: ['photo', 'decor', 'makeup', 'band', 'mc', 'bride', 'kompang', 'inai'],
  },
  bookings: [
    { id: 'B-1042', vendorId: 7, packageId: '7-1', date: '2027-02-14', total: 4800, note: 'Morning Akad, afternoon Sanding.', status: 'confirmed', createdAt: '2026-10-02', depositDeadline: '2026-11-03',
      fee: { amount: 96, paidAt: '2026-10-05', method: 'FPX · Maybank2u', fpxFee: 1, receiptId: 'WEEV-B1042-F' },
      payments: [{ label: 'Deposit', amount: 1440, due: '2026-11-03', paidAt: '2026-10-20', method: 'Bank transfer', vendorConfirmedAt: '2026-10-21' }, { label: '2nd Payment', amount: 1920, due: '2026-11-08' }, { label: 'Final Balance', amount: 1440, due: '2027-02-07' }] },
    { id: 'B-1057', vendorId: 10, packageId: '10-1', date: '2027-02-14', total: 6500, note: '', status: 'deposit_due', createdAt: '2026-10-14', depositDeadline: '2026-11-13',
      payments: [{ label: 'Deposit', amount: 1950, due: '2026-11-13' }, { label: '2nd Payment', amount: 2600, due: '2026-12-16' }, { label: 'Final Balance', amount: 1950, due: '2027-02-07' }] },
    { id: 'B-1063', vendorId: 11, packageId: '11-1', date: '2027-02-14', total: 1800, note: 'Akad makeup at 6:00 AM.', status: 'requested', createdAt: '2026-11-10', payments: [] },
    // past and closed bookings, so every status can be demoed (PM review 2026-11-11)
    { id: 'B-0988', vendorId: 29, packageId: '29-0', date: '2026-10-31', total: 450, note: 'Henna night at home, Shah Alam.', status: 'completed', createdAt: '2026-09-02', depositDeadline: '2026-10-02',
      fee: { amount: 9, paidAt: '2026-09-04', method: "Touch 'n Go", receiptId: 'WEEV-B0988-F' },
      payments: [{ label: 'Deposit', amount: 225, due: '2026-10-02', paidAt: '2026-09-05', method: 'DuitNow', vendorConfirmedAt: '2026-09-05' }, { label: 'Final Balance', amount: 225, due: '2026-10-24', paidAt: '2026-10-24', method: 'Cash', vendorConfirmedAt: '2026-10-31' }] },
    { id: 'B-1049', vendorId: 23, packageId: '23-0', date: '2027-02-14', total: 900, note: '', status: 'requested', createdAt: '2026-11-07', payments: [] },
    { id: 'B-1051', vendorId: 18, packageId: '18-1', date: '2027-02-14', total: 2500, note: 'Entrance song: Selamat Pengantin Baru.', status: 'declined', createdAt: '2026-11-01', payments: [], cancelReason: 'Fully booked on this date' },
    { id: 'B-1038', vendorId: 26, packageId: '26-0', date: '2027-02-14', total: 800, note: '', status: 'deposit_due', createdAt: '2026-10-04', depositDeadline: '2026-11-05',
      payments: [{ label: 'Deposit', amount: 240, due: '2026-11-05' }, { label: '2nd Payment', amount: 320, due: '2026-12-16' }, { label: 'Final Balance', amount: 240, due: '2027-02-07' }] },
  ],
  saved: [21],
  compare: [],
  votes: {},
  liked: [],
  savedReels: [],
  followed: [],
  invitation: {
    template: 'songket', bride: 'Nurul Aina', groom: 'Muhammad Hakim', parents: 'Mr. Rahman bin Ali & Mrs. Salmah binti Yusof',
    date: '2027-02-14', time: '11:00 AM – 4:00 PM', venue: 'Dewan Seri Kenanga, Seksyen 7, Shah Alam', mapUrl: 'https://maps.google.com/?q=Shah+Alam',
    ayat: 'And among His signs is that He created for you mates from among yourselves, that you may dwell in tranquility with them. (Ar-Rum: 21)',
    aturcara: [{ time: '11:00 AM', item: 'Guest arrival' }, { time: '12:30 PM', item: 'Bride & groom entrance' }, { time: '1:00 PM', item: 'Main banquet lunch' }, { time: '4:00 PM', item: 'Event concludes' }],
    rsvpClose: '2027-02-01',
    invited: 120,
  },
  rsvps: [
    { id: 'r1', name: 'Mak Long Zaitun', phone: '012-555 1201', attending: true, count: 6, message: 'Congratulations Aina, wishing you a lifetime of happiness!', at: '2026-11-08' },
    { id: 'r2', name: 'Farid & Ilya', phone: '017-201 8890', attending: true, count: 2, message: "Can't wait to celebrate with you both!", at: '2026-11-08' },
    { id: 'r3', name: 'Cikgu Halim', phone: '019-330 4410', attending: false, count: 0, message: 'Sorry I cannot make it, attending a course in Johor. Wishing you both the best!', at: '2026-11-09' },
    { id: 'r4', name: 'ABC Office Crew', phone: '011-2233 4455', attending: true, count: 12, message: '', at: '2026-11-10' },
  ],
  tabung: [
    { id: 't1', amount: 1500, note: 'October salary', at: '2026-10-28' },
    { id: 't2', amount: 800, note: 'Festive savings', at: '2026-11-05' },
  ],
  chats: CHATS,
  recent: ['modern pelamin', 'makeup bangi'],
  vendorBookings: VENDOR_BOOKINGS,
  listing: {
    status: 'verified', about: vendorById(ME_VENDOR)!.about, packages: vendorById(ME_VENDOR)!.packages, capacity: 2,
    blocked: ['2026-12-25', '2026-12-26'],
    templates: ['Thank you! I will check my schedule and reply within 1 hour.', 'This date is still available. Feel free to book directly through the app.', 'Sorry, this date is fully booked. Would you like to check another date?'],
    replies: {}, reported: [],
    coverageAreas: ['Selangor', 'WP Kuala Lumpur', 'WP Putrajaya'],
    outOfAreaFee: 150,
  },
  videos: VENDOR_VIDEOS,
  vendorChats: {
    'B-1066': [{ id: 'v1066a', me: false, text: 'Hi sis, can you do bridal makeup for 2 outfit changes?', time: '10:14', at: '2026-11-10T10:14' }],
  },
  applications: APPLICATIONS,
  suspended: [],
  reviewReports: REVIEW_REPORTS,
  hiddenReviews: [],
  contentReports: CONTENT_REPORTS,
  vendorReports: [
    { id: 'VR-101', vendorId: 22, reason: 'Asked to pay a different account', detail: 'Vendor asked me in chat to transfer the deposit to a personal account, not the registered business account shown on the booking.', reporter: 'Nurul Huda', at: '2026-11-10', status: 'open' },
  ],
  subscription: { tier: 'free', referralCode: 'WEEV-AYU-01' },
  promos: [
    { id: 'P-1', vendorId: 10, badge: 'RM 500 OFF', title: 'Early Year Modern Pelamin', subtitle: 'Hall & home bookings · free bridal dining table', validUntil: '2026-12-31', img: 'img/gen/decor-2.jpg' },
    { id: 'P-2', vendorId: 7, badge: 'FREE ALBUM', title: '2027 Akad + Sanding Package', subtitle: '800 edited photos + 3-min highlight video', validUntil: '2026-12-20', img: 'img/gen/photographer.jpg' },
    { id: 'P-3', vendorId: 18, badge: 'EVENT PROMO', title: 'Live Acoustic Garden & Hall', subtitle: 'Full sound system + 2 custom song requests', validUntil: '2027-01-15', img: 'img/gen/band-4.jpg' },
    { id: 'P-4', vendorId: 26, badge: 'COMBO DEAL', title: 'Kompang + Hadrah 15-Member Troupe', subtitle: 'Matching songket attire · free entrance procession', validUntil: '2027-01-31', img: 'img/gen/kompang-4.jpg' },
  ],
  audit: AUDIT,
  featured: [7, 10, 21],
};

/** v2: start signed out; old v1 sessions were auto-signed-in as the demo couple */
const KEY = 'weev.en.v2';
/** first visit on this browser: App sends a fresh visitor from Home to the login screen after the splash */
export const FIRST_VISIT = (() => { try { return !localStorage.getItem(KEY); } catch { return false; } })();
const load = (): AppState => {
  try {
    const s = localStorage.getItem(KEY);
    return s ? { ...initial, ...JSON.parse(s) } : initial;
  } catch { return initial; }
};

interface Ctx { s: AppState; set: (fn: (s: AppState) => Partial<AppState>) => void; reset: () => void; toast: (msg: string, tone?: ToastTone, action?: ToastAction) => void; toastMsg: string | null; toastTone: ToastTone; toastAction: ToastAction | null }
/** ok = something happened; info = a refusal or hint (never a success tick) */
export type ToastTone = 'ok' | 'info';
/** optional one-tap action on a toast, e.g. Undo after a delete (toast stays 5s instead of 2.4s) */
export interface ToastAction { label: string; run: () => void }
const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<AppState>(load);
  const [toastMsg, setToast] = useState<string | null>(null);
  const [toastTone, setTone] = useState<ToastTone>('ok');
  const [toastAction, setAction] = useState<ToastAction | null>(null);
  // admin suspensions/hidden reviews and the demo vendor's edits reach every customer screen (see mock.ts)
  applyOverlay({ mine: loadReviews(), suspended: s.suspended, hiddenReviews: s.hiddenReviews, removedReels: s.videos.filter(v => v.status === 'removed').map(v => v.id), me: { id: ME_VENDOR, about: s.listing.about, packages: s.listing.packages, blocked: s.listing.blocked, replies: s.listing.replies, gallery: s.listing.gallery, cancelPolicy: s.listing.cancelPolicy } });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: demo still works in memory */ } }, [s]);
  const set = useCallback((fn: (s: AppState) => Partial<AppState>) => setS(p => ({ ...p, ...fn(p) })), []);
  // reset restores the sample data but keeps you signed in
  const reset = useCallback(() => setS(p => ({ ...initial, authed: p.authed })), []);
  const toast = useCallback((msg: string, tone: ToastTone = 'ok', action?: ToastAction) => {
    setToast(msg);
    setTone(tone);
    setAction(action ?? null);
    window.clearTimeout((toast as unknown as { t?: number }).t);
    (toast as unknown as { t?: number }).t = window.setTimeout(() => { setToast(null); setAction(null); }, action ? 5000 : 2400);
  }, []);
  return <StoreCtx.Provider value={{ s, set, reset, toast, toastMsg, toastTone, toastAction }}>{children}</StoreCtx.Provider>;
}

export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
};

/* ---------- shared helpers ---------- */
export const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
export const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const daysBetween = (from: string, to: string) => Math.round((new Date(to + 'T00:00:00').getTime() - new Date(from + 'T00:00:00').getTime()) / 864e5);
export const shortlistedCats = (e: MajlisEvent | null): CategoryId[] => (e ? (Object.keys(e.shortlist) as CategoryId[]) : []);
