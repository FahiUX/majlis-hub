# Retro: Majlis Hub

- **Project:** Majlis Hub (customer app, Wave 1)
- **Phase:** 5, front-end build (React 19 + Vite + Tailwind v4 + Lucide), `src/`
- **Date:** 2026-11-11
- **Sources:** `/Users/fahi.abss/project-wedding-repo/conversation.md` (prototype corrections 2026-11-06 to 2026-11-10) + user instructions 2026-11-11
- **Stakeholder feedback (10 points):** see `docs/MODULE_FEATURE_SPEC.md` v2.0 header and rows. Not copied here.

Every rule below was first fixed in `preview/prototype.html`. Status ☐ = not yet checked in the React app.

---

## Standing user rules

| # | Rule | User's words | Status (React) |
|---|---|---|---|
| U1 | Mobile-first. Phone screen is the target. | "we using mobile take note" | ☐ |
| U2 | No visible scrollbars anywhere; pages still scroll. | "all page have scroll i dont want that. we using mobile take note." | ☐ |
| U3 | Every back button must work on a real tap, and return to where the user came from. | "then please fix back button." | ☐ |
| U4 | Full-bleed media: Inspirasi video fills the screen behind a transparent status bar. | "make sure full" | ☐ |
| U5 | Home hero: green gradient + pattern background. | "home page, can you make background gradiant (green + pattern)" | ☐ |
| U6 | Home hero: no radius, no corner stroke gaps, event card blends in (borderless). | touch-ups: no radius, no corner gaps, blend the card in | ☐ |
| U7 | Home hero bottom fades green into white (kertas), 150px fade, 104px bottom padding. | "i mean greend and white blend" | ☐ |
| U8 | Do not tighten the hero. "1 step" was reverted; ask what "1 step" means before moving any layout. | "drag to up 1 step" then "revert back please." | ☐ |
| U9 | Home categories use the isometric illustrations (not line icons), with a green drop shadow. Small icons elsewhere stay Lucide. | "kan u but greend shadow there" / "nice2. thanks." | ☐ |
| U10 | Photos, video and illustrations come from AGY (pane 3) only. No Wikimedia or stock. | "hhmm the photo look fuck. hahaaha, go ask pane 3 help to generated for you." | ☐ |
| U11 | Phase 5 is front end only: mock data, simulated payments, nothing sent or charged. | "no need backend just front end bro." | ☐ |
| U12 | Phase 5 code follows `figma-standard-ui`; every build wave is checked by Retro, PM and QA agents before it is shown. | "went you build this consider to use /figma-standard-ui and call retro agent pm and QA agent to check your work." | ☐ |
| U13 | Trust feel, minimal text. | "i want the apps feel trust confident. went user read the apps. ohh, i trist this apps." | ☐ |

---

## Code rules

### C1. Visible scrollbar
- **User:** "all page have scroll i dont want that. we using mobile take note."
- **Found in:** prototype, every page (fixed with `.phone *{scrollbar-width:none}`)
- **Symptom:** Scrollable containers showed a desktop scrollbar inside the phone frame.
- **Detect:** `grep -nE "scrollbar-width:\s*none" src/index.css && grep -nE "::-webkit-scrollbar\s*\{\s*display:\s*none" src/index.css` must both hit. Then `grep -rnE "scrollbar-(thin|auto|gutter)|scrollbar-width:\s*(auto|thin)|::-webkit-scrollbar\s*\{[^}]*(width|height):\s*[1-9]" src` must return nothing. Playwright: on every route, `document.querySelectorAll('*')` with `scrollHeight>clientHeight` and `offsetWidth-clientWidth>0` must be empty.
- **Fix:** Keep the global rule in `src/index.css` `@layer base`: `* { scrollbar-width: none; } *::-webkit-scrollbar { display: none; }`. Remove any local override.
- **Exceptions:** Scrolling itself stays (`overflow-y-auto` is fine). Do not set `overflow:hidden` to "fix" it.
- **Side effects:** None.
- **Status:** global rule ✅ present in `src/index.css` · per-route Playwright check ☐

### C2. Back button covered by an overlay
- **User:** "then please fix back button."
- **Found in:** prototype vendor gallery (`.gallery .top`, heart button)
- **Symptom:** The heart button's `::after{inset:-4px}` hit-area expander had no positioned parent of its own, so it anchored to `.gallery .top` and covered the back button. Taps went to the heart.
- **Detect:** `grep -rnE "(after|before):(absolute|inset)|after:-?inset|before:-?inset|-inset-|inset-\[-|absolute inset-0" src --include=*.tsx` and, for each hit, confirm the nearest ancestor with `relative` is the element itself or its own wrapper, not a header/top row that also holds a `TopBar` back button. Playwright: for every route that renders `TopBar`, do a real `page.getByRole('button',{name:'Kembali'}).click()` (no `force:true`) and assert the URL changed; also assert `document.elementFromPoint(center of back button)` is the button or inside it.
- **Fix:** Give the element that owns the expander `relative` (Tailwind `relative`). Keep expanders inside their owner. Back button sits above overlays (`relative z-10` on the TopBar row if a full-bleed image/gradient is behind it).
- **Exceptions:** Full-screen sheets/modals that are meant to block the page.
- **Side effects:** Back must return to the origin screen, not always home: `TopBar` `back(fallback)` uses history first, `fallback` only on deep link. Check vendor screen opened from Search, Compare and Inspirasi.
- **Status:** ☐ all `TopBar` routes

### C3. Hero gradient, pattern and fade must be real elements
- **User:** "home page, can you make background gradiant (green + pattern)" / "i mean greend and white blend"
- **Found in:** prototype `.home-hero` (gradient + gold radial glow + songket diamond SVG pattern; fade was `.home-hero::after`)
- **Symptom:** In the prototype the green-to-white fade was a `::after`. Pseudo-elements do not exist in the DOM tree, so they vanish in html-to-Figma capture and break figma-standard-ui layer mapping (U12).
- **Detect:** `grep -nE "(before|after):|::before|::after" src/modules/home/HomeScreen.tsx src/index.css` must return no hero-related hits. Playwright: hero has child elements for gradient, pattern and fade (e.g. `[data-layer=hero-fade]`).
- **Fix:** Render the gradient as the hero's own `background`, the pattern as an `<svg>` or `<div>` child (`absolute inset-0 pointer-events-none`), and the fade as a `<div>` child 150px tall, `linear-gradient(to bottom, transparent, var(--color-kertas))`, `pointer-events-none`. Hero bottom padding 104px (U7, U8).
- **Exceptions:** `.skeleton` shimmer and other non-hero CSS-only effects.
- **Side effects:** Decorative children must be `pointer-events-none` and `aria-hidden` so they do not repeat C2.
- **Status:** ☐ Home

### C4. Hero full-bleed: no radius, no corner gaps
- **User:** touch-ups: no radius, no corner stroke gaps, blend the card in
- **Found in:** prototype Home hero + event card + status bar
- **Symptom:** Hero had rounded corners and a stroke, leaving light gaps at the corners; the event card had a border that separated it from the hero.
- **Detect:** `grep -nE "rounded|border|ring-|mx-|m-[1-9]" ` on the hero root and event-card lines in `src/modules/home/HomeScreen.tsx`. Playwright: hero `getBoundingClientRect()` left = 0, width = viewport width, top = 0; computed `border-radius` = `0px`, `border-width` = `0px`.
- **Fix:** Hero root `w-full rounded-none border-0`, no horizontal margin, starts at top 0 behind a transparent status bar. Event card: no border, no ring; separate with shadow only (`shadow-float`).
- **Exceptions:** Cards below the hero keep their brand radius.
- **Side effects:** Status bar text/icons must stay readable on green (light variant).
- **Status:** ☐ Home

### C5. Inspirasi video full-bleed
- **User:** "make sure full"
- **Found in:** prototype Inspirasi feed
- **Symptom:** Video did not cover the screen; status bar sat on its own background.
- **Detect:** Playwright on `/inspirasi`: each `video` rect equals the viewport (width and height), `object-fit` = `cover`; status bar/top bar background is transparent.
- **Fix:** Reel container `fixed inset-0` (or `h-dvh w-full`), `<video className="w-full h-full object-cover">`, top bar transparent over it.
- **Exceptions:** None.
- **Side effects:** Back/close buttons over video need contrast (white/95 chip, as `TopBar transparent`).
- **Status:** ☐ Inspirasi

### C6. Category art: isometric PNG + green shadow
- **User:** "kan u but greend shadow there"
- **Found in:** prototype Home "Kategori" grid (commits abd18b2, 3fb0bbf)
- **Symptom:** Line icons looked generic; art without shadow looked flat.
- **Detect:** `grep -rn "img/cat/" src --include=*.tsx` must hit for every category tile; `grep -rnE "drop-shadow" src/modules/home/HomeScreen.tsx` must hit. `ls public/img/cat/` must hold one PNG per category in spec v2.0.
- **Fix:** `<img src="/img/cat/cat-<key>.png" alt="" className="... [filter:drop-shadow(0_6px_6px_rgba(14,94,75,.28))]">`. New v2.0 categories (Bride Assistant, Inai, Kompang, Penyanyi) need new art from AGY in the same style, never a reused or similar image.
- **Exceptions:** Small icons elsewhere stay Lucide line icons. Art stays at 256px (intentional, see M3).
- **Side effects:** Brief AGY with the original 13:08 style block.
- **Status:** ☐ Home

### C7. Media only from AGY
- **User:** "hhmm the photo look fuck. hahaaha, go ask pane 3 help to generated for you."
- **Found in:** mood board (Wikimedia placeholders)
- **Symptom:** Stock/Wikimedia photos looked off-brand.
- **Detect:** `grep -rnE "https?://[^\"' ]+\.(jpe?g|png|webp|mp4|gif)|wikimedia|unsplash|pexels|picsum|placehold" src` must return nothing. Every `src=` points under `/img/` or `/video/` in `public/`.
- **Fix:** Use existing `public/img/gen`, `public/img/cat`, `public/video` files, or brief AGY (no text, no logos, Malaysian setting, brand palette).
- **Exceptions:** Lucide icons.
- **Side effects:** Check each new AGY image for slipped-in text before use.
- **Status:** ☐ all modules

### C8. Front end only, no network
- **User:** "no need backend just front end bro."
- **Found in:** Phase 5 scope (spec v2.0 "Build scope")
- **Symptom:** n/a (preventive).
- **Detect:** `grep -rnE "fetch\(|axios|XMLHttpRequest|WebSocket|supabase|firebase|stripe|import\.meta\.env\.VITE_.*(KEY|URL)" src` must return nothing. Playwright: no requests to non-localhost hosts while clicking through booking deposit and Tabung.
- **Fix:** Read/write from `src/data` mock + `src/store.tsx`. Payments show a simulated success screen labelled as demo.
- **Exceptions:** Google Fonts stylesheet.
- **Side effects:** None.
- **Status:** ☐ all modules

### C9. figma-standard-ui layout
- **User:** "went you build this consider to use /figma-standard-ui and call retro agent pm and QA agent to check your work."
- **Found in:** Phase 5 standing rule
- **Symptom:** n/a (preventive). Layouts built with margins, absolute offsets or pseudo-elements do not map to Auto Layout.
- **Detect:** `grep -rnE "\b-?m[trblxy]?-[0-9]|\bspace-[xy]-|-m[trblxy]?-[0-9]|absolute" src --include=*.tsx` and review each hit; spacing must be `gap-*` + padding. Row containers `flex w-full` with `justify-between`; text `min-w-0`, metadata `truncate`; no `opacity-*` on active/completed text.
- **Fix:** Replace margins with parent `gap`; replace `space-*` with `flex flex-col gap-*`; truncation via `truncate`; drop text opacity, use colour tokens (`text-muted`).
- **Exceptions:** Decorative absolute layers (C3), sheets/modals, video overlays (C5). `mx-auto` for centring.
- **Side effects:** Re-run C2 after moving anything.
- **Status:** ☐ all modules

### C10. Review gate before showing
- **User:** same as C9.
- **Detect:** Each wave has a Retro pass (this file updated), a PM check against `docs/MODULE_FEATURE_SPEC.md` v2.0 rows, and a QA Playwright run (C1, C2, C5 checks) logged before the user sees it.
- **Fix:** Do not show a wave until all three are logged.
- **Status:** ☐ Wave 1

---

## Mistakes & lessons

### M1. Heart `::after` hit-area covered the back button
- **What:** 44px hit-area expander (`::after{inset:-4px}`) on the gallery heart anchored to the wrong positioned parent and swallowed taps on back.
- **Found by:** real Playwright clicks, not screenshots.
- **Lesson:** Hit-area expanders need their own `relative` owner. Verify back buttons with real clicks (no `force`), every route. → C2.

### M2. `between()` regex edit deleted helper functions
- **What:** A scripted edit that replaced text between two markers matched a wider span than intended and removed helper functions in between.
- **Lesson:** Regex/marker replacements over a large file must be anchored to unique markers and followed by a diff check (count functions before/after, run the page). Prefer exact-string edits.

### M3. AGY "fixed" the intentional 256px resize
- **What:** Claude-1 downscaled the category art 1024 → 256px on purpose. AGY saw the size change as a bug and kept regenerating/"fixing" the images until told to stop.
- **Lesson:** When a helper agent shares the same files, tell it which edits are intentional and which files are now off-limits, in the same message that hands off the work.

### M4. Moved layout on an unclear instruction ("1 step")
- **What:** "drag to up 1 step" was read as tightening padding 104→72 and fade 150→120. The user asked to revert.
- **Lesson:** When a spatial instruction is ambiguous, ask what it means (which element, which direction, how much) before changing layout. → U8.

### M5. Wikimedia placeholders on the mood board
- **What:** Stock photos were used as placeholders and the user rejected them.
- **Lesson:** Placeholder media is still judged as design. Brief AGY from the start. → C7.

---

## Deferred

- B4 vendor and admin screens (Wave 2), including V-8 video upload and A-7 moderation.
- Real motion video (Veo/Runway or vendor footage); current reels are Ken Burns clips over stills.

---

## 2026-12-11: Customer-only auth, warm neutrals, Round 1 fixes

**Scope:** login/sign-up made customer-only (role toggle and role step gone, "Are you a vendor?" link to `/v`); warm neutral tokens (`line`/`line2` retuned; new `surface`, `sunk`, `line-input`, `frame`, `shadow-card`); `bg-white` → `bg-surface` (177 hits); lilac hover → `sunk`; `docs/UI-SKILLS.md` added; `DESIGN-SYSTEM.md` updated. 4 read-only reviewers, then Round 1 fixes (Tempa login hero, input borders + focus rings, press states, toast tone, pink heart, compare check, urgency colours, tap targets, MoneyBar `pucuk-400`).

### Went well
- The designer audit came before the token change, so the swap was driven by findings, not taste. Field helpers (`FIELD_BOX`, `inputCls`, `fieldCls`, admin `INPUT`) now share `border-line-input` + `focus:ring-4 ring-pucuk-200`.
- Parallel read-only reviewers caught things one pass missed (inputs skipped by the regex, hero fade pushing Categories below the fold).

### Went wrong / root causes
- **M6. Line-bound regex missed ~11 inputs.** The class swap only matched when `className` sat on the same line as `<input`; multi-line JSX tags slipped through. Root cause: text regex over JSX, no count check before vs after.
- **M7. Git Bash rewrote `/masuk` into a Windows path.** Screenshots silently showed Home, and nobody noticed until later. Root cause: MSYS path conversion on CLI args, and no check that the screenshot showed the route that was asked for.
- **M8. Fixed the seam, broke the fold.** Lengthening the hero fade hid the colour seam but used up vertical space; Round 1 shortened it again. Root cause: changed a gradient to fix a spacing problem. Same family as U7/U8.
- **M9. Reviewer reports were truncated** and had to be resent. Root cause: long free-form reports, no size cap.

### Retro check (a), 2026-12-11
Scanned every `<input|textarea|select>` opening tag in `src` (multi-line aware, 115 tags), including helper and `focus-within` wrappers:
- **On `border-line2`:** only `auth/OtpStep.tsx:79`. Empty OTP digit boxes use `border-line2` (#D3C8BA, below 3:1 on surface). They have a focus ring. Should be `border-line-input`.
- **No custom focus ring** (they rely on the global `:focus-visible` outline only): `tabung/TabungScreen.tsx:140` (note), `vendorapp/Listing.tsx:213` (days before event), `chat/Composer.tsx:52` (caption, on a dark overlay), `kad/KadShare.tsx:20` (read-only link, acceptable).
- Everything else is covered by a helper or wrapper. Checkbox, radio, range and file inputs use the global outline (not visually checked). Ring strength differs: `/60` in kits, `/70` in auth/OTP.
- Admin: all fields go through `INPUT` (focus + `focus-within`). Clean.

### Rules for next round
- **R1.** For class migrations, list targets with a multi-line JSX scan (parse to the closing `>`), not `grep` on one line. Record counts before and after, and say what is left. → M2, M6.
- **R2.** Run every route-based CLI (Playwright, screenshots) with `MSYS_NO_PATHCONV=1`, and assert the URL or heading in the capture before trusting it.
- **R3.** Fix the right property. A visual seam gets a colour fix; space problems get a spacing fix. After any hero change, check the first category row is above the fold at 390×844.
- **R4.** Reviewer replies: at most 15 findings, each `file:line - issue - fix`, max ~400 words. Long detail goes in a second message if asked for.
- **R5.** Inputs: `border-line-input` + `focus(-within):ring-4 ring-pucuk-200/60` through a shared helper only. No inline field styling. Never `outline-none` without a ring on the field or its wrapper.

---

## 2026-12-11: Round 2, money and trust

**Scope:** customer money copy rewritten in `booking/{BookingDetail,BookingSheets,MoneyBar}`, `vendor/{VendorScreen,VendorTabs,BookSheet}`, `tabung/TabungScreen`, `inspirasi/ReelSheets`, `home/HomeScreen`. "Floating (WEEV Escrow)" → "Held safely by WEEV" (pill green). Release button hidden until the event date. Deposits shown as RM with % in brackets. Disabled CTAs on reason sheets now say "Pick a reason". BookSheet: "No payment now". MoneyBar: "Confirmed" → "Committed". Tabung overdue card gets "Pay now".

### Misses (retro scan, customer side only)
- **Jargon:** `BookingDetail.tsx:153` heading "Payment schedule & WEEV Escrow"; `auth/LoginScreen.tsx:146` "Escrow-protected"; `auth/SignUpFlow.tsx:126` "escrow updates".
- **% without RM:** `data/mock.ts:164` cancel policy "50% deposit refunded" (shown in VendorTabs policy).
- **Disabled, no reason:** `VendorTabs.tsx:161` and `VendorScreen.tsx:179` (report sheets, both Round 2 files); `TabungScreen.tsx:129` Save record; `planner/WizardScreen.tsx:131` Next; `planner/SuggestStep.tsx:178`; `search/CompareTray.tsx:23`; `auth/OtpStep.tsx:103`.
- **Duplicate money copy:** pay flow says "held until after your event / you release it" three times (`BookingSheets.tsx:129` pill, `:149` footnote, `:170` banner).
- **Release-before-event:** gate lives only at the call site (`BookingDetail.tsx:172`); `ReleaseApprovalSheet` (`BookingSheets.tsx:319`) has no date guard of its own.

### Rule check
- R1: no class migration this round; the jargon sweep was file-scoped, not repo-wide, so it missed auth. R2/R3/R4: not verifiable from the diff. R5: rings held everywhere and `OtpStep:78` now uses `line-input`, but "shared helper only" broke: 8 inline field class strings in Round 2 files (`BookingSheets:200,388,458`, `BookSheet:127,156`, `VendorScreen:219`, `ReelSheets:100`, `TabungScreen:140`).

### Rules for next round
- **R6.** Copy fixes are repo-wide: after changing a term, `grep -rni` the old term across all of `src` (customer side) and list what is left, including headings and auth.
- **R7.** Every `disabled` CTA states why in its label or helper text. Grep `disabled=` in every touched file before handover.
- **R8.** Money rules live in the component, not the caller: a release sheet guards the event date itself. One reassurance line per sheet.

---

## 2026-12-11: Round 3, component grammar

**Scope:** shared grammar in `components/ui.tsx` + `index.css`: `PRESS`, `field`/`field-within` utilities, `shadow-card`, gold `Stars`, icon `StatusChip` (tinted, no solid aubergine), `Countdown`, `PageTitle` (`onDark`). Two writers in one worktree, split by file: Claude (ui, css, booking, vendor, tabung, planner, auth), Neon/Gemini (home, search, inspirasi, kad, chat).

### Misses (retro scan, customer side; vendorapp, admin, Splash excluded)
- **Radii:** clean. Only `vendor/BookSheet.tsx:148` checkbox `rounded-[6px]`.
- **Data cards still `border border-line`:** `booking/BookingSheets.tsx:131,204,268`; `planner/SuggestStep.tsx:186`; `inspirasi/ReelSheets.tsx:126`.
- **Lilac used for status, not selection:** `vendor/VendorTabs.tsx:70-73` (availability banner), `:94,:105` ("1 slot left" calendar + legend); `auth/OtpStep.tsx:96` (resend pill).
- **Long input string instead of `field`** (all have an error state, and `field` has no error variant): `auth/AccountScreen.tsx:25`, `booking/ReviewSheet.tsx:54`, `planner/CustomChecklist.tsx:65`, `planner/WizardScreen.tsx:91`, `tabung/TabungScreen.tsx:132`, `vendor/BookSheet.tsx:127`; `auth/authUtils.tsx:16` `FIELD_BOX` is still a parallel helper. Neon's kad files used `field` + `!border-bahaya` instead.
- **Ad-hoc stars:** `booking/BookingDetail.tsx:32` (fill-ink), `:116` (hand-built 5 stars, not `<Stars>`); `planner/SuggestStep.tsx:159,190` (fill-ink); `search/compareRows.tsx:28` (fill-current); `search/VendorCard.tsx:98` (`text-emas`, not `emas-teks`).
- **Titles:** tab roots Home, Planner and Messages use `PageTitle`. Auth h1s (`LoginScreen:142`, `SignUpFlow:75,122`, `OtpStep:62` at 26px) copy the class string with different leading and tracking. `chat/MessagesScreen.tsx:17` passes a redundant `className="text-ink"`, left over from before the `onDark` change.
- **`PRESS` not adopted outside auth:** 14 hand-rolled `active:scale` across `home/HomeScreen` (5), `inspirasi/ReelSlide` (3), `chat/ChatScreen` (2), `kad/KadEditor` (2), `search/SearchScreen`, `search/VendorCard`. All are Neon's files.

### Two-agent split
- No overwrites found; file ownership held. The problems came at the seam: a shared component's API changed while it was being used. `PageTitle` shipped as `text-ink` only, Home's dark hero needed `onDark`, and Messages kept a defensive override. Neon never picked up `PRESS` and `field` error handling, so the two halves use different press and error idioms.

### Rule check
- R1: not met. No before/after counts were recorded, and the scan above found about 30 leftovers. R2/R3/R4: cannot be checked from the diff (hero changed; the fold was not re-checked on record). R5: partial. Rings hold, but there are 6 inline strings plus `FIELD_BOX`. R6: held (only code identifiers keep "escrow"). R7: mostly held; `planner/SuggestStep.tsx:162` Swap gives no reason. R8: held (`BookingSheets.tsx:330`).

### Rules for next round
- **R9.** Freeze shared APIs before a parallel split. The owner of `ui.tsx` posts final prop signatures (including dark and error variants) before the other agent starts. A later change is broadcast, and the owner greps every call site.
- **R10.** Every shared primitive covers its states. `field` needs an error variant (`field-error`), and `Stars` covers inline single-star ratings, so nobody has a reason to hand-roll one.
- **R11.** Close each grammar round with one cross-owner grep (`active:scale`, `focus:ring`, `border border-line`, `<Star `, `<h1`, `bg-pucuk-(50|100)`) over all customer files, run by one agent, with counts for each owner.

---

## 2026-12-11: Round 4, signature weave

**Scope:** new `components/WeaveRibbon.tsx` (`WeaveRibbon`, `ThreadTie`), API frozen before the split (Claude). Claude: `/majlis` ribbon (`PlannerScreen:57`), `ThreadTie` on deposit paid (`BookingSheets:126`), vendor-side Tempa (`BookSheet:76`, `VendorScreen` states), `FIELD_BOX` rebuilt on `field-within`. Neon: Home ribbon (`HomeScreen:74`, `onDark`), `WEAVE_PATTERN` overlay removed, Tempa empty states in search, compare and chat. `tsc --noEmit` clean.

### R11 final grep (customer side; vendorapp/admin excluded)
| Check | Claude | Neon |
|---|---|---|
| `EmptyState` without `pose=` | 1 (`vendor/VendorTabs.tsx:124`, "No reviews yet", still `icon=`) | 0 |
| `WEAVE_PATTERN` | 0 | 0 |
| inline `focus:ring-pucuk-200/60` | 1 (`auth/OtpStep.tsx:77`) | 0 |
| `active:scale` outside `PRESS` | 0 | 0 (14 last round) |
| solid status pills | 0 | 0 |

### Brand lock
Nothing changed under `preview/logos/final` or `public/brand`. No new files in `public/img/tempa`. Every Tempa goes through `TempaPose` (11 existing poses) or `WeevLogo variant="mascot"`. `TempaPose` only swapped `bg-[#FAF7EF]` for `bg-kertas`.

### Misses
- `VendorTabs:124` was missed in the vendor-side Tempa pass.
- OTP boxes still use an inline ring string. `field-error` (R10) was never built, so `FIELD_BOX` and kad still use `!border-bahaya`.
- Four zero-byte junk files in the repo root (`,+`, `void`, `{,`, `setOpen(false)}`). These come from shell redirects where JSX was pasted into a command.

### Rule check / split
- R9 held: the `WeaveRibbon` props were frozen and both owners call them as specified, with no defensive overrides. R11 held, run here.
- R10 is half done: `Stars` is fine, `field-error` is missing.
- The split was clean. No overwrites, and Neon's `active:scale` debt is cleared.

### Rules for next round
- **R12.** Before handover, `git status --short` must show only intended files. Delete any zero-byte or odd-named files. Write code to a file; never echo it through the shell.
- **R13.** A "cover all X" task ends with a grep for every X (e.g. `<EmptyState` without `pose=`), and the count goes in the handover.

---

## 2026-12-11: Vendor App Round 1

**Scope:** customer grammar brought to `src/modules/vendorapp`. Claude: `VendorApp`, `Bookings`, `Calendar`, `kit` (frozen first: `inputCls` on `field`, `Card` on `shadow-card`). Neon: `Listing`, `Onboarding`, `Videos`, `Inbox`, `Reviews`. 9 files, +63/-62.

### R11/R13 grep (vendorapp)
| Check | Claude | Neon |
|---|---|---|
| `rounded-(lg\|md\|sm\|[14px])` | 0 | 0 |
| `bg-surface border border-line` card | 1 (`VendorApp:154` draft banner; `Calendar:15` is a day cell) | 0 |
| `bg-pucuk-` | 2: `Bookings:264` selected (ok); `Calendar:17` booked status (miss) | 2: `Reviews:105` selected, `Onboarding:21` drag-over (both ok) |
| solid `bg-hijau text-white`, not action/tick | 2 (`VendorApp:292` plan hero, `Calendar:18` "Full" cell) | 0 |
| `active:scale` / inline `focus:ring-pucuk-200/60` / `fill-ink` | 0 / 0 / 0 | 0 / 0 / 0 |
| `EmptyState` without `pose=` | 0 | 0 |
| `disabled=` with no stated reason | 5, all bounds (`Bookings:128,130` paging, `Calendar:59,61` capacity, `:80` past days) | 1 (`Inbox:95` empty Send) |

### Misses
- `Bookings:76` search field is hand-styled `border-line-input focus-within:border-hijau` with no ring: R5.
- `field-error` (R10) is still missing, so `inputCls` uses `!border-bahaya`.
- R12 failed: zero-byte junk `p.id` in the repo root (same shell-redirect cause as Round 4).

### Split
Clean. `kit.tsx` was frozen before the split, all 5 Neon files consume `inputCls`/`Card` unchanged, and there are no overwrites or overrides.

### Rule for next round
- **R14.** Status never borrows selection or action colours: calendar and status cells use tinted status tokens, not `bg-pucuk-*` or solid `bg-hijau`.

---

## 2026-12-11: Round 5, flow + user tests

**Scope:** 2 flow reviewers and 3 persona tests (bride, skeptical father, wedding guest). Claude: planner wizard (draft in `sessionStorage`, discard sheet, per-type categories), auth sign-up, booking + new `MoneyFaq.tsx`, tabung. Neon: kad (guest RSVP saved in `localStorage`), inspirasi, chat, copy in home and compare. 22 files changed plus 1 new.

### What the user tests taught us
- The father wanted to know where the money goes before he would trust the app. The answer is a plain FAQ next to the payment, not more reassurance lines.
- The bride lost her wizard answers when she went back or browsed. A draft has to survive navigation.
- The new user saw the demo couple's wedding and asked if it was someone else's account. Seed data shown to a stranger reads as a privacy leak.
- The guest could not tell whether her RSVP went through. A returning guest needs to see "You've responded" and a way to change it.

### R11/R13 grep (changed files)
| Check | Claude | Neon |
|---|---|---|
| `disabled` with no reason | 3 (`LoginScreen:237,241` social buttons while busy, `SuggestStep:223` slider) | 4 (`ChatScreen:235`, `ReelSheets:101` empty Send; `KadGuest:121,123` stepper bounds) |
| inline focus ring | 0 | 1 (`Composer:56` dark `focus:ring-white/25`) |
| `active:scale` / solid pills / `EmptyState` without pose / visible "pax" | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| decorative `bg-pucuk` | 0 | 1 (`CompareScreen:61` voter chips, R14) |
| literal "1 days" | 0, but `{n} days` is unguarded in `BookingSheets:442` and `TabungScreen:96` | 0, but unguarded in `HomeScreen:68,142,143` |

R12 held: `git status` shows only src files and `MoneyFaq.tsx`, with no junk in the root. No file is over 500 lines (largest: `BookingSheets` at 466).

### Misses / logic risks
- **Sign-up wipe** (`LoginScreen:84`): the store is shared and persisted. The vendor app (`kit.tsx:12`, `Inbox:18`) and admin (`logic.ts:68`) read `s.bookings`, `s.chats` and `s.userName`, so one demo sign-up empties the vendor and admin demos until `reset()`.
- **Wizard draft:** a stored draft overrides `?fresh=1`, but no caller ever passes that parameter. Leaving by the tab bar or browser back never clears the draft, so "Edit event" reopens it later. `SuggestStep:82` hardcodes the key instead of using `WIZ_KEY`. Forward steps use `nav` but the Back button uses `swap`, which leaves duplicate history entries.
- **KadGuest:** the RSVP key `weev.kad.myRsvp` is not scoped to an invitation, so a host previewing their own card, or a new account, sees a stale "You've responded".
- Dark variant of `field` is still missing (R10), which is why `Composer` has an inline ring.

### Rules for next round
- **R15.** Every new client-storage key is scoped to its owner (invitation, event or user id). Every exit path clears it, and the key is imported, never retyped.
- **R16.** A state wipe or reset names every reader of the fields it touches (customer, vendorapp, admin) and keeps the cross-app demo data intact. Counts like `{n} days` go through a plural helper.

---

## 2026-12-11: Rounds 6–7, user review + payment model

**Scope:** Round 6 (`cbc5eba`) was the user's own Playwright-annotated review: ribbon redesign, multi-event kad, home makeover. Round 7 (uncommitted, 23 src files) is payment model option 1: WEEV collects only a 2% booking fee that locks the date, the deposit and instalments go straight to the vendor (customer "I've paid", vendor "Received"), and escrow is gone. R9 held: Claude froze `BookingFee`/`vendorConfirmedAt` and `BOOKING_FEE_PCT`/`bookingFee`/`feeOf` first, then did the customer side; Neon did vendorapp, admin, home and chat.

### The lesson
The 17 Nov team minutes (`team-chat-kami-pasti-berjaya.md` ~L2889) already said "profit from booking fee + vendor subscription". The PRD drifted to milestone escrow, five rounds built on the PRD, and nobody compared the two until the user asked. Polish rounds can't catch a wrong business model: the money flow has to be checked against the source decision before the first screen is built.

### R11/R13 grep (changed files)
- escrow/payout wording: 0. "held/released" is left only for the date hold (`ui.tsx:80`, `BookingDetail:93,102`, `BookingSheets:88`, `VendorTabs:64-105`). `VendorTabs:72` still says "pay deposit to lock in", but the fee locks the date now.
- hard-coded 2%: 2 copy strings (`HomeScreen:102`, `VendorApp:317`), not `BOOKING_FEE_PCT`. No `0.02`.
- instalments paid through a WEEV `PaySheet`: 0 (PaySheet takes only the fee). `active:scale` outside `PRESS`, inline rings, solid pills, "1 days": 0.
- No file is over 500 lines (largest is `VendorApp` at 345). `git status` shows only the 23 src files, with no junk in the root (R12 held). `money.ts` self-check passes.

### Logic risks
- **`feeOf` fallback:** on old data, a locked booking takes the deposit's `paidAt` as the fee date. Admin `feeRevenue` then counts these derived fees as real revenue.
- **Lapse:** `effective()` still uses `depositDeadline` and the reminder kind `'deposit'`, but both now mean the fee. The names are wrong even though the logic works.
- **Self-reported money:** `money().paid`, `tabungBalance` and `refundToday` count a customer's "I've paid" before the vendor confirms. The booking fee is in neither `committed` nor `paid`, so total spend is under-reported.
- **`refundedAt` is never set:** the FAQ promises a full fee refund on a vendor no-show, but no code path does it.

### Rules for next round
- **R17.** Before building any money, pricing or business-model flow, quote the deciding line from the team minutes next to the PRD section it maps to. If they differ, stop and ask the user. Never pick one yourself.
- **R18.** Every number and promise in copy comes from code: rates go through `BOOKING_FEE_PCT`-style constants, and every promise (refund, confirm, lock) needs a code path that sets its field. List any promise without one in the handover.

---

## 2026-12-12: Round 9, Bahasa Melayu + product decisions

**Scope:** the user decided 7 product questions: (1) BM = yes, (2) helpline + company info = yes, (3) demo text behind a demo mode = yes, (4) guest privacy = yes, (5) deposit protection stays as is (fee refund + claim help only), (6) new vendor photos = no, (7) unique invite links = yes. R9 held: Claude froze `src/prefs.tsx` first (`usePrefs`/`useT`/`tr`/`tx`, `getLang`). Dictionaries are auto-merged from `src/i18n/*.ts` via `import.meta.glob`, one file per module so owners never collide. Keys are the exact English string, and a missing key falls back to English. `PrefsProvider` keys its children on `lang`, so the whole app remounts on a switch and plain helpers (`fmtDate`, `StatusChip`) can read `getLang()`. `src/support.ts` holds helpline placeholders. Split: Neon did kad/home/chat/inspirasi/vendorapp, guest privacy and invite IDs (`inviteIdOf` slug, `#/jemputan/<id>`, not-found state). Three Claude subagents did booking+tabung, planner+vendor and search. Claude did App/ui/auth/core dicts, helpline and the demo switch. ~1,500 keys across 12 files.

### Misses
- **M10. Same English, different BM.** 13 keys were translated differently in different files (Undo = 'Buat asal' / 'Batal', Wedding = 'Perkahwinan' / 'Kahwin', Requested = 'Dimohon' / 'Diminta'). The file that merges last wins, so the UI was inconsistent. Root cause: each agent translated on its own, with no shared glossary. A conflict-scan script and canonical values fixed it.
- **M11. Agents re-reported solved work.** Every subagent flagged "`fmtDate`/`StatusChip` in `ui.tsx` still English", but the owner had already made them language-aware. Root cause: the R9 freeze gave the API but did not say what the shared pieces already handle.
- **M12. Data labels leaked in English.** Store labels like '2nd Payment' showed untranslated in Home reminders: translation happens at render, and one render point (Neon's) skipped it. The "DAYS" label in the countdown ring was missed too.
- **M13. Key drift.** One `t()` key differed from its dictionary key by a trailing full stop, so it fell back to English with no error.
- **R12 failed again:** zero-byte `(e.at` and `{title` in the repo root (shell redirects).

### Open items
- `src/support.ts` still has placeholders. The user needs to supply the real WhatsApp number, SSM number and address.
- Guest privacy works like this: opening an invite link signs the demo account out. Check that this does not wipe the cross-app demo data (R16).

### Rules for next round
- **R19.** One glossary for shared terms. `src/i18n/glossary.ts` holds the canonical BM for every term that appears in more than one module (Undo, Wedding, Requested, statuses, money words). Module dictionaries import it or copy it word for word, and the brief links it before translation starts. The R9 freeze note also lists what shared helpers already handle (e.g. "`fmtDate`/`StatusChip` are language-aware"), so agents don't redo or re-report them.
- **R20.** An i18n check is part of every round's verify step (R11). One script reports: (a) the same key with different values across dictionaries, (b) `t()`/`tr()` keys with no exact dictionary match (catches punctuation and case drift), (c) visible English literals in JSX that skip `t()`. The counts go in the handover, and all three must be 0.
- **R21.** Data stays English; translate only at render. Store values (payment labels, statuses, kinds) are never translated in the store. Before handover, grep every render point of each data label field (e.g. `\.label\b`, `kind`, `status`) across all owners and confirm each one goes through `tr()`. Same idea as R13: count every X.
