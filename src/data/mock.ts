import type { Category, CategoryId, ChatMsg, Instalment, Package, Reel, Review, Vendor } from './types';

export const CATS: Category[] = [
  { id: 'photo', name: 'Photo & Video', art: 'cat-foto', split: 28, keywords: ['photo', 'video', 'foto', 'photographer', 'videographer'] },
  { id: 'decor', name: 'Pelamin & Decor', art: 'cat-pelamin', split: 25, keywords: ['pelamin', 'decor', 'dekor', 'flowers', 'floral'] },
  { id: 'makeup', name: 'Bridal Makeup', art: 'cat-makeup', split: 14, keywords: ['makeup', 'mak andam', 'bridal', 'mua'] },
  { id: 'band', name: 'Singer / Band', art: 'cat-band', split: 10, keywords: ['band', 'singer', 'acoustic', 'music', 'live'] },
  { id: 'mc', name: 'MC / Emcee', art: 'cat-mc', split: 8, keywords: ['mc', 'emcee', 'host', 'juruacara'] },
  { id: 'bride', name: 'Bride Assistant', art: 'cat-bride', split: 6, keywords: ['bride assistant', 'pengapit', 'assistant', 'bridesmaid'] },
  { id: 'kompang', name: 'Kompang & Hadrah', art: 'cat-kompang', split: 5, keywords: ['kompang', 'hadrah', 'traditional', 'drums'] },
  { id: 'inai', name: 'Henna (Inai)', art: 'cat-inai', split: 4, keywords: ['inai', 'henna', 'mehndi'] },
];
export const catById = (id: CategoryId) => CATS.find(c => c.id === id)!;

/** one dedicated photo per category (re-rendered 19 Nov 2026) */
export const FALLBACK_IMG: Record<CategoryId, string> = {
  photo: 'img/gen/photographer.jpg', decor: 'img/gen/pelamin.jpg', makeup: 'img/gen/makeup.jpg', band: 'img/gen/band.jpg',
  mc: 'img/gen/mc.jpg', bride: 'img/gen/bride-assistant.jpg', kompang: 'img/gen/kompang.jpg', inai: 'img/gen/inai.jpg',
};

const PLAN3: Instalment[] = [
  { label: 'Deposit', pct: 30, daysBefore: null },
  { label: '2nd Payment', pct: 40, daysBefore: 60 },
  { label: 'Final Balance', pct: 30, daysBefore: 7 },
];
/** low-deposit plan for some vendors, so Compare shows real differences */
const PLAN4: Instalment[] = [
  { label: 'Deposit', pct: 20, daysBefore: null },
  { label: '2nd Payment', pct: 30, daysBefore: 90 },
  { label: '3rd Payment', pct: 30, daysBefore: 30 },
  { label: 'Final Balance', pct: 20, daysBefore: 7 },
];
const PLAN2: Instalment[] = [
  { label: 'Deposit', pct: 50, daysBefore: null },
  { label: 'Final Balance', pct: 50, daysBefore: 7 },
];

const pkgs = (vid: number, base: number, items: [string, number, string[]][], plan = PLAN3): Package[] =>
  items.map(([name, mult, includes], i) => ({
    id: `${vid}-${i}`, name, price: Math.round((base * mult) / 50) * 50, includes,
    depositPct: plan[0].pct, plan,
  }));

/** review pool; each vendor gets its own 3 (no review is ever by the demo user) */
const REVIEW_POOL: Review[] = [
  { name: 'Hafiz R.', rating: 5, date: 'Oct 2026', text: 'Very professional and punctual. Everything promised in the package was delivered with zero hidden charges.', reply: 'Thank you Mr. Hafiz, wishing you both a happy marriage!' },
  { name: 'Siti Mariam', rating: 4, date: 'Sep 2026', text: 'Beautiful work. Arrived slightly late on the day due to heavy traffic, but still finished everything on time.', reply: 'Apologies for the delay — we have added extra travel buffer for upcoming events.' },
  { name: 'Liyana & Danial', rating: 5, date: 'Sep 2026', text: 'Easy to deal with from day one. Fast replies and practical suggestions that fit our budget.' },
  { name: 'Puan Rosnah', rating: 5, date: 'Aug 2026', text: 'My daughter was thrilled. Even the aunties asked for their contact for their own kids’ weddings.' },
  { name: 'Azlan', rating: 4, date: 'Aug 2026', text: 'Neat and polite team. Would appreciate sending the hall setup checklist a bit earlier.' },
  { name: 'Nadia Hanim', rating: 5, date: 'Jul 2026', text: 'Worth every ringgit. Even with last-minute changes, they stayed calm and sorted everything out.', reply: 'Thank you Nadia! It was a joy working with your family.' },
  { name: 'Khairul A.', rating: 3, date: 'Jul 2026', text: 'Good overall, though communication a week before the event was a bit slow.', reply: 'Thanks for the feedback. We now have a dedicated coordinator for final-week prep.' },
  { name: 'Farah & Imran', rating: 5, date: 'Jun 2026', text: 'Guests kept complimenting them. We will definitely recommend them to friends getting married next year.' },
];
const reviewsFor = (i: number): Review[] => [0, 3, 5, 1, 6, 2].map(k => REVIEW_POOL[(i + k) % REVIEW_POOL.length]);

const busy = ['2027-02-13', '2027-02-21', '2027-03-06'];
/** vendors with a seeded booking in store.tsx; keep in sync with the initial bookings there */
const SEEDED_BOOKED = [7, 10, 11, 18, 23, 26, 29];

/** town coordinates for distance from the event place (C-1.1) */
export const AREAS: Record<string, [number, number]> = {
  'Shah Alam': [3.0733, 101.5185], 'Petaling Jaya': [3.1073, 101.6067], 'Kuala Lumpur': [3.1390, 101.6869], 'Puchong': [3.0280, 101.6178],
  'Bangi': [2.9255, 101.7764], 'Klang': [3.0449, 101.4456], 'Cyberjaya': [2.9213, 101.6559], 'Subang Jaya': [3.0567, 101.5851],
  'Kajang': [2.9927, 101.7909], 'Seremban': [2.7297, 101.9381], 'Putrajaya': [2.9264, 101.6964], 'Rawang': [3.3213, 101.5767],
};
export const TOWNS = Object.keys(AREAS);
/** road-ish km (straight line x1.25) from the town named in `place` (default Shah Alam) */
export const kmFrom = (v: { lat: number; lng: number }, place?: string) => {
  const town = TOWNS.find(t => place?.includes(t)) ?? 'Shah Alam';
  const [la, ln] = AREAS[town];
  const r = Math.PI / 180, dLa = (v.lat - la) * r, dLn = (v.lng - ln) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(la * r) * Math.cos(v.lat * r) * Math.sin(dLn / 2) ** 2;
  return Math.max(1, Math.round(6371 * 2 * Math.asin(Math.sqrt(h)) * 1.25));
};

type Seed = [number, CategoryId, string, string, string, number, number, number, string, number, boolean?];
// id, cat, name, area, state, km, rating, reviews, reply, base price, freelancer
const SEEDS: Seed[] = [
  [7, 'photo', 'Lensa Kasih Studio', 'Shah Alam', 'Selangor', 6, 4.9, 143, '1 hr', 4800],
  [12, 'photo', 'Bingkai Abadi Films', 'Petaling Jaya', 'Selangor', 21, 4.8, 88, '2 hrs', 3900],
  [13, 'photo', 'Cahaya Senja Photography', 'Seremban', 'Negeri Sembilan', 62, 4.7, 41, '3 hrs', 2800, true],
  [10, 'decor', 'Teratak Pelamin', 'Puchong', 'Selangor', 19, 4.9, 102, '2 hrs', 6500],
  [14, 'decor', 'Seri Kenanga Dekor', 'Bangi', 'Selangor', 27, 4.7, 66, '4 hrs', 4800],
  [15, 'decor', 'Laman Bunga Events', 'Kuala Lumpur', 'WP Kuala Lumpur', 24, 4.8, 39, '2 hrs', 8200],
  [11, 'makeup', 'Andaman Seri Ayu', 'Bangi', 'Selangor', 27, 5.0, 47, '1 hr', 1800, true],
  [16, 'makeup', 'Wajah Berseri by Kak Ros', 'Klang', 'Selangor', 18, 4.8, 92, '2 hrs', 2200, true],
  [17, 'makeup', 'Glow Bridal Studio', 'Cyberjaya', 'Selangor', 33, 3.9, 28, '3 hrs', 1500],
  [18, 'band', 'Akustik Rindu', 'Kuala Lumpur', 'WP Kuala Lumpur', 22, 4.9, 57, '1 hr', 2500],
  [19, 'band', 'Irama Kasih Band', 'Shah Alam', 'Selangor', 8, 4.7, 34, '3 hrs', 3800],
  [20, 'band', 'Suara Syahdu Duo', 'Kajang', 'Selangor', 35, 4.8, 21, '2 hrs', 1600, true],
  [8, 'mc', 'Amir Hakimi', 'Kuala Lumpur', 'WP Kuala Lumpur', 24, 4.8, 61, '30 min', 1200, true],
  [21, 'mc', 'Kak Long Emcee', 'Shah Alam', 'Selangor', 5, 4.9, 109, '1 hr', 1500, true],
  [22, 'mc', 'Faizal Bicara', 'Seremban', 'Negeri Sembilan', 64, 3.7, 23, '2 hrs', 800, true],
  [23, 'bride', 'Pengapit Setia', 'Petaling Jaya', 'Selangor', 20, 4.9, 38, '1 hr', 900, true],
  [24, 'bride', 'Dara Assist', 'Bangi', 'Selangor', 29, 4.7, 19, '2 hrs', 650, true],
  [25, 'bride', 'Teman Raja Sehari', 'Kuala Lumpur', 'WP Kuala Lumpur', 23, 4.8, 44, '1 hr', 1200],
  [26, 'kompang', 'Kompang Warisan Kg. Baru', 'Kuala Lumpur', 'WP Kuala Lumpur', 25, 4.9, 72, '3 hrs', 800],
  [27, 'kompang', 'Hadrah Nurul Iman', 'Klang', 'Selangor', 17, 4.8, 36, '2 hrs', 1100],
  [28, 'kompang', 'Paluan Seri Selangor', 'Shah Alam', 'Selangor', 9, 3.8, 25, '4 hrs', 600],
  [29, 'inai', 'Inai by Mira', 'Subang Jaya', 'Selangor', 14, 5.0, 53, '1 hr', 450, true],
  [30, 'inai', 'Henna Kasturi', 'Kuala Lumpur', 'WP Kuala Lumpur', 23, 4.8, 31, '2 hrs', 380, true],
  [31, 'inai', 'Jari Berseri Henna', 'Seremban', 'Negeri Sembilan', 61, 4.7, 17, '3 hrs', 300, true],
  // second wave of listings, so every category has 5 and swaps/compare have real choice (PM #3)
  [33, 'photo', 'Momen Indah Studio', 'Subang Jaya', 'Selangor', 9, 4.8, 64, '1 hr', 3500],
  [34, 'photo', 'Kisah Kita Visuals', 'Kajang', 'Selangor', 30, 4.6, 27, '2 hrs', 2400, true],
  [35, 'decor', 'Anggun Pelamin', 'Klang', 'Selangor', 15, 4.8, 58, '2 hrs', 5200],
  [36, 'decor', 'Taman Impian Dekor', 'Putrajaya', 'WP Putrajaya', 28, 4.6, 22, '3 hrs', 3900],
  [37, 'makeup', 'Seri Wajah Bridal', 'Shah Alam', 'Selangor', 4, 4.9, 81, '1 hr', 2000, true],
  [38, 'makeup', 'Andam Ayu Puchong', 'Puchong', 'Selangor', 16, 4.7, 33, '2 hrs', 1400, true],
  [39, 'band', 'Gema Harmoni', 'Petaling Jaya', 'Selangor', 18, 4.8, 45, '2 hrs', 2900],
  [40, 'band', 'Melodi Pengantin', 'Bangi', 'Selangor', 30, 4.6, 19, '3 hrs', 1900, true],
  [41, 'mc', 'Ustaz Rizal MC', 'Klang', 'Selangor', 16, 4.9, 77, '1 hr', 1300, true],
  [42, 'mc', 'Hana Bicara', 'Subang Jaya', 'Selangor', 10, 4.7, 26, '2 hrs', 1000, true],
  [43, 'bride', 'Sahabat Pengantin', 'Shah Alam', 'Selangor', 6, 4.8, 31, '1 hr', 800, true],
  [44, 'bride', 'Bidadari Assist', 'Kajang', 'Selangor', 31, 4.6, 14, '2 hrs', 550, true],
  [45, 'kompang', 'Kompang Seri Puchong', 'Puchong', 'Selangor', 17, 4.8, 40, '2 hrs', 700],
  [46, 'kompang', 'Hadrah Al-Amin', 'Shah Alam', 'Selangor', 5, 4.7, 23, '3 hrs', 950],
  [47, 'inai', 'Inai Seri Klang', 'Klang', 'Selangor', 16, 4.8, 29, '1 hr', 350, true],
  [48, 'inai', 'Henna Puteri', 'Petaling Jaya', 'Selangor', 19, 4.6, 12, '2 hrs', 280, true],
];

/** portfolio photos per category: real Malaysian editorial shots + img/gen/v1, avoiding repeats */
const g = (...n: string[]) => n.map(x => `img/gen/${x}.jpg`);
const IMG: Record<CategoryId, string[]> = {
  photo: g('photographer', 'couple', 'v1/photographer', 'planning', 'v1/couple'),
  decor: g('pelamin', 'decor-2', 'venue', 'v1/pelamin', 'v1/venue'),
  makeup: g('makeup', 'makeup-3', 'v1/makeup', 'couple', 'v1/bride-assistant'),
  band: g('band', 'band-2', 'band-3', 'band-4', 'v1/band'),
  mc: g('mc', 'mc-2', 'mc-3', 'mc-4', 'v1/mc'),
  bride: g('bride-assistant', 'bride-2', 'bride-3', 'bride-4', 'v1/bride-assistant'),
  kompang: g('kompang', 'kompang-2', 'kompang-3', 'kompang-4', 'v1/kompang'),
  inai: g('inai', 'inai-2', 'inai-3', 'inai-4', 'v1/inai'),
};

const PKG_ITEMS: Record<CategoryId, [string, number, string[]][]> = {
  photo: [['Akad Only', 0.55, ['4 hrs coverage', '300 edited photos', 'Online gallery']], ['Akad + Sanding', 1, ['10 hrs coverage', '800 edited photos', '3-min highlight video', '30-page album']], ['2-Day Premium', 1.6, ['2 full days coverage', 'Full photo + video', 'Drone footage', 'Pre-wedding shoot']]],
  decor: [['Mini Pelamin', 0.6, ['12ft Pelamin', 'Fresh flowers', 'Songket cushions']], ['Pelamin + Bridal Table', 1, ['20ft Pelamin', 'Bridal dining table', 'Aisle walkway', 'Lantern lighting']], ['Full Hall Decor', 1.7, ['24ft Pelamin', 'Guest table centerpieces', 'Photo booth', 'Floral entrance arch']]],
  makeup: [['Akad Makeup', 0.6, ['1 makeup session', 'Hijab styling', '1x touch-up']], ['Akad + Sanding', 1, ['2 makeup sessions', '2 outfit changes', 'Hijab & veil styling']], ['Full Bridal + Mother', 1.5, ['3 makeup sessions', 'Mother-of-the-bride makeup', 'Accessory rental']]],
  band: [['Acoustic Duo (2 sets)', 0.6, ['2 sets x 45 min', 'Compact sound system']], ['Full Band (3 sets)', 1, ['3 sets x 45 min', 'Full sound system', '1 custom song request']], ['Band + Grand Entrance', 1.4, ['4 sets', 'Custom entrance song', 'Extra vocalist']]],
  mc: [['4-Hour Event', 1, ['Bilingual EN/BM', 'Event itinerary', 'Vendor coordination']], ['Akad + Sanding', 1.6, ['2 ceremonies', 'Prayer & formal hosting', 'Pre-event rehearsal']]],
  bride: [['Akad (4 hrs)', 1, ['Dress & veil assistance', 'Touch-ups', 'Hantaran coordination']], ['Akad + Sanding (10 hrs)', 1.8, ['Full-day bridal shadow', 'Timeline management', 'Guest greeting assist', 'Emergency kit']]],
  kompang: [['Kompang (10 members)', 1, ['Bridal procession', 'Matching attire']], ['Kompang + Hadrah', 1.6, ['15 members', '30-min Hadrah', 'Selawat performance']]],
  inai: [['Fingers & Palms', 1, ['Both hands', 'Minimalist pattern']], ['Full Bridal Henna', 1.8, ['Hands & feet', 'Traditional intricate art', 'Home henna night session']]],
};

const ALL_VENDORS: Vendor[] = SEEDS.map(([id, cat, name, area, state, km, rating, reviews, reply, base, freelancer], i) => {
  const imgs = IMG[cat];
  const k = SEEDS.filter(s => s[1] === cat).findIndex(s => s[0] === id);
  return {
    id, cat, name, area, state, km, rating, reviews, reply, freelancer,
    img: imgs[k % imgs.length],
    gallery: [...new Set([imgs[k % imgs.length], ...imgs, FALLBACK_IMG[cat]])],
    lat: AREAS[area][0] + (k - 1) * 0.004, lng: AREAS[area][1] + (k - 1) * 0.004,
    halal: cat === 'makeup' || cat === 'inai' ? k !== 2 : undefined,
    capacity: [1500, 800, 300][k] ?? 500,
    limited: i % 4 === 1 ? ['2027-02-14', '2027-02-28'] : ['2027-02-28'],
    isNew: reviews < 25,
    since: ['May 2026', 'Jun 2026', 'Jul 2026', 'Aug 2026'][i % 4],
    about: `${name} is based in ${area} and serves weddings and events across ${state}. We prioritize clear communication, transparent pricing, and punctual delivery.`,
    // first vendor per category keeps the default plan (seeded bookings use it); others vary
    packages: pkgs(id, base, PKG_ITEMS[cat].map(([n, m, inc]) => [n, m, k === 1 ? ['Free pre-event consultation', ...inc] : k === 2 ? ['5% early-bird discount', ...inc] : inc]),
      k === 1 ? PLAN4 : k === 2 ? PLAN2 : cat === 'inai' || cat === 'mc' ? PLAN2 : PLAN3),
    cancelPolicy: 'Cancel 60+ days before event: 50% deposit refunded. Less than 60 days: deposit is non-refundable.',
    // some vendors are already taken on the demo event date, but never the ones Aina has booked (PM audit B2)
    busy: i % 2 === 0 && i < 24 && !SEEDED_BOOKED.includes(id) ? [...busy, '2027-02-14'] : busy,
    sampleReviews: reviewsFor(i),
  };
});
/** `km` = distance from Shah Alam (default); screens with an event use kmFrom(v, event.place) */
ALL_VENDORS.forEach(v => { v.km = kmFrom(v); });
/** a suspended listing, reachable only by old links (C-2.0 error state) */
ALL_VENDORS.push({ ...ALL_VENDORS[0], id: 32, name: 'Studio Kilauan (suspended)', suspended: true, reviews: 12 });
/** live listings only */
export const VENDORS: Vendor[] = ALL_VENDORS.filter(v => !v.suspended);
export const vendorById = (id: number) => ALL_VENDORS.find(v => v.id === id);
export const fromPrice = (v: Vendor) => Math.min(...v.packages.map(p => p.price));

export const REELS: Reel[] = [
  { id: 1, vendorId: 10, video: 'video/reel-2.mp4', poster: 'video/reel-2.jpg', title: 'Cream & dusty rose pelamin, 4-hr setup', loc: 'Puchong', desc: 'Modern concept for hotel banquet halls. Carved cream panels, fresh roses, and fairy lights. Package includes pelamin, bridal table, and aisle walkway.', tags: '#pelamin #modernwedding #weddingmalaysia', likes: 8950, shares: 1210, views: '97K',
    comments: [{ name: 'Aisyah Z.', text: 'Love the color palette, so clean! How much is this package?', time: '5h', likes: 22 }, { name: 'Teratak Pelamin', vendor: true, text: 'Hi Aisyah, this package starts from RM 6,500. Message us to check your date!', time: '4h', likes: 9 }] },
  { id: 2, vendorId: 11, video: 'video/reel-3.mp4', poster: 'video/reel-3.jpg', title: 'Natural Akad makeup, lasts 12 hours', loc: 'Bangi', desc: 'For brides who want to look like themselves, just more radiant. Sweat-proof finish ideal for daytime events. Includes hijab and veil styling.', tags: '#bridalmakeup #akad #muamalaysia', likes: 21300, shares: 2400, views: '302K', comments: [] },
  { id: 3, vendorId: 7, video: 'video/reel-1.mp4', poster: 'video/reel-1.jpg', title: 'Behind the scenes: kampung wedding film', loc: 'Shah Alam', desc: 'We capture every candid moment from the kitchen to the pelamin. 3-minute highlight film delivered within 2 weeks.', tags: '#weddingvideo #kenduri #photographer', likes: 12400, shares: 860, views: '184K',
    comments: [{ name: 'Hafiz Rahman', text: 'Their highlight video honestly made us cry. Highly recommended!', time: '2h', likes: 48 }, { name: 'Lensa Kasih Studio', vendor: true, text: 'Thank you so much Mr. Hafiz!', time: '1h', likes: 12 }] },
  { id: 4, vendorId: 18, video: 'video/reel-4.mp4', poster: 'video/reel-4.jpg', title: 'Live acoustic set at a garden reception', loc: 'Kuala Lumpur', desc: '2-hour acoustic set for evening receptions: entrance march, guest requests, and romantic classics. Full sound system provided.', tags: '#weddingband #acoustic #weddingmalaysia', likes: 6420, shares: 540, views: '71K',
    comments: [{ name: 'Nurul Huda', text: 'Such a soothing voice! Can we request classic Malay songs?', time: '3h', likes: 15 }, { name: 'Akustik Rindu', vendor: true, text: 'Of course! Just send us your playlist and we will prepare it.', time: '2h', likes: 6 }] },
  { id: 5, vendorId: 21, video: 'video/reel-5.mp4', poster: 'video/reel-5.jpg', title: 'Grand entrance hosting, lively start to finish', loc: 'Shah Alam', desc: 'Bilingual emcee for hall and home receptions. Keeps the itinerary on schedule and guests engaged without going over the top.', tags: '#emcee #weddinghost #events', likes: 9870, shares: 1120, views: '133K', comments: [] },
];

export const CHATS: Record<number, ChatMsg[]> = {
  7: [{ id: 's7a', me: false, text: 'Hi Aina! Congratulations on your upcoming wedding.', time: '09:02', at: '2026-11-11T09:02' }, { id: 's7b', me: true, text: 'Thank you! Can we include a pre-wedding shoot as well?', time: '09:05', at: '2026-11-11T09:05' }, { id: 's7c', me: false, text: 'Sure! We can do the pre-wedding session at Taman Botani.', time: '09:12', at: '2026-11-11T09:12' }],
  11: [{ id: 's11a', me: true, text: 'Hi sis, are you free for 14 Feb Akad at 9:00 AM?', time: '21:40', at: '2026-11-10T21:40' }, { id: 's11b', me: false, text: 'I have a 6:00 AM slot available for Akad makeup.', time: '21:52', at: '2026-11-10T21:52' }],
  10: [{ id: 's10a', me: false, text: 'Pelamin color palette has been updated — please take a look.', time: '15:20', at: '2026-11-09T15:20' },
    { id: 's10b', me: false, photo: 'img/gen/pelamin.jpg', album: 's10', time: '15:21', at: '2026-11-09T15:21' }, { id: 's10c', me: false, photo: 'img/gen/venue.jpg', album: 's10', time: '15:21', at: '2026-11-09T15:21' }, { id: 's10d', me: false, photo: 'img/gen/planning.jpg', album: 's10', time: '15:21', at: '2026-11-09T15:21' }],
};

export const PHONES: Record<number, string> = { 7: '012-334 8810', 10: '017-662 4401', 11: '019-220 7314' };
/** every vendor has a (fictional) number; shown only after the vendor accepts */
export const phoneFor = (id: number) => PHONES[id] ?? `01${(id % 8) + 1}-${String(200 + id * 37).padStart(3, '0')} ${String(1000 + id * 271).slice(-4)}`;

/* ---------- Wave 2: admin + vendor edits flow back into the customer app ---------- */
const ALL_REELS = [...REELS];
const BASE = new Map(ALL_VENDORS.map(v => [v.id, { suspended: v.suspended, busy: v.busy, about: v.about, packages: v.packages, sampleReviews: v.sampleReviews, rating: v.rating, reviews: v.reviews, gallery: v.gallery, cancelPolicy: v.cancelPolicy }]));
export interface Overlay {
  suspended: number[]; hiddenReviews: string[]; removedReels: number[];
  /** reviews written in the app (vendor/reviews.ts), counted into rating + count everywhere (search card, compare, profile) */
  mine: { vendorId: number; rating: number }[];
  me: { id: number; about: string; packages: Package[]; blocked: string[]; replies: Record<string, { text: string }>; gallery?: string[]; cancelPolicy?: string };
}
/**
 * Re-applies store state onto the static vendor list so every customer screen (search, home, profile, planner) sees it.
 * ponytail: mutates module data from the store on each render (idempotent, cheap at 25 vendors); move vendors into
 * AppState if the list ever gets big or needs a real backend.
 */
export function applyOverlay(o: Overlay) {
  ALL_VENDORS.forEach(v => {
    const b = BASE.get(v.id)!;
    v.suspended = b.suspended || o.suspended.includes(v.id);
    const mine = o.mine.filter(r => r.vendorId === v.id);
    v.reviews = b.reviews + mine.length;
    v.rating = v.reviews ? (b.rating * b.reviews + mine.reduce((t, r) => t + r.rating, 0)) / v.reviews : 0;
    v.sampleReviews = b.sampleReviews.filter(r => !o.hiddenReviews.includes(`${v.id}|${r.name}|${r.date}`));
    if (v.id === o.me.id) {
      v.about = o.me.about; v.packages = o.me.packages;
      v.gallery = o.me.gallery?.length ? o.me.gallery : b.gallery; v.cancelPolicy = o.me.cancelPolicy || b.cancelPolicy;
      v.busy = [...b.busy, ...o.me.blocked];
      v.sampleReviews = v.sampleReviews.map(r => { const rep = o.me.replies[`${r.name}|${r.date}`]; return rep ? { ...r, reply: rep.text } : r; });
    }
  });
  VENDORS.splice(0, VENDORS.length, ...ALL_VENDORS.filter(v => !v.suspended));
  REELS.splice(0, REELS.length, ...ALL_REELS.filter(r => !o.removedReels.includes(r.id) && !vendorById(r.vendorId)?.suspended));
}
