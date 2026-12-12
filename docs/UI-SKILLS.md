# WEEV UI Improvement Playbook (skills lineup)

> For every agent (Claude, Antigravity/Neon, subagents) doing UI work on WEEV.
> Skills live in `~/.claude/skills` (116 installed). This is the ~35 that apply to UI, in the order to run them.
> Started 2026-12-11. Scope: **user (customer) screens first**. Vendor app (`/v`) and admin come later.

---

## 0. The bar (non-negotiable)

1. **Brand lock.** Read `docs/brand/LOGO.md` (majlis-hub repo) before touching logo, W, Tempa, icons, splash or animation. Use `preview/logos/final/` files only. Never redraw, re-trace or AI-generate them. Locked colours: Aubergine `#2E1741`, Pink `#DB619B`, Gold `#E8B536`, Linen `#FAF7EF`, White.
2. **Surface model** (`DESIGN-SYSTEM.md` §1): linen canvas, white `surface` with border or `shadow-card`, `sunk` for neutral fills and hover, warm `line`/`line2`, `line-input` on inputs. Lilac `pucuk-*` only for brand/selected states. No cool greys, no new hardcoded hex.
3. **Accessibility:** WCAG 2.2 AA minimum. Text 4.5:1, UI edges 3:1, tap targets 44×44, visible focus, respects reduced motion.
4. **Customer and vendor are separate.** `/masuk` and `/daftar` are customer-only. Vendors enter through `/v`.
5. **Ownership.** One writer per file. `src/components/Splash.tsx` + `splash.css` belong to the animation agent (Neon). Do not edit them.
6. **Proof.** `npx tsc --noEmit` clean, before/after screenshots at 400×860 (mobile frame), UI/UX + Retro review agents each build round (`AI-AGENT.md`).
7. **No silent downgrades.** If a step is skipped or a check fails, say so in the handover.

---

## 1. Set the bar
| Skill | Use |
|---|---|
| `constraint-driven-development` | Section 0 above is the contract. Re-read it before each round. |
| `stitch-design-taste` | Taste reference for `DESIGN-SYSTEM.md` (the project's DESIGN.md). Update that file, do not create a second one. |

## 2. Review (read-only, no edits)
| Skill | Use |
|---|---|
| `better-interface` | Main audit per screen: accessibility, layout, writing, type, colour, polish. |
| `design:design-critique` | Hierarchy, consistency, usability. |
| `web-design-guidelines` | Rule-by-rule compliance on the TSX. |
| `awwwards` | Judge against Mobile Excellence: what separates "fine" from "premium". |
| `interface-review` | Regressions in the uncommitted diff before each commit. |

## 3. Explore before committing
| Skill | Use |
|---|---|
| `variant` | 2–3 versions of a key piece (Home hero, vendor card, booking CTA); user picks. |
| `state-machine` | Every state of a component (empty, loading, error, long text) on one page. |
| `break` | Stress test: long Malay names, RM 1,000,000, 0 reviews, no photo. |
| `imagegen-frontend-mobile` | Concept references only. **Never** the logo, W or Tempa. |
| `minimalist-ui` | Reference for warm-monochrome editorial feel. Not a palette source. Lives in `~/.agents/skills` only (not `~/.claude/skills`), so Claude subagents can't load it via the Skill tool; read its SKILL.md directly. |

## 4. Fix, one layer at a time
| Layer | Skills |
|---|---|
| Layout | `better-layout` |
| Type | `better-typography` |
| Colour | `better-colors`, `design-system` (tokens only, inside the brand lock) |
| Polish | `better-ui` (radius, shadow, icons, press states, motion) |
| Copy | `better-writing`, `copywriting`, `no-ai-slop`, `marketing-psychology` (sign-up, booking, deposit) |
| Accessibility | `better-accessibility` |
| Motion | `vercel-react-view-transitions` |
| Code | `frontend-ui-engineering`, `vercel-react-best-practices`, `vercel-composition-patterns`, `incremental-implementation` |

## 5. Check
| Skill | Use |
|---|---|
| `browser-testing-with-devtools` | Real-browser pass, console clean. |
| `performance-optimization` | Image weight, 1080p MP4, bundle size. |
| `code-simplification`, `ponytail-review` | Catch over-engineering in the round's diff. |
| `doubt-driven-development` | Fresh-context challenge on the big calls. |
| UI/UX + Retro agents | Every build round, unprompted. |

---

## Not used (and why)
- `ui-ux-pro-max`, `ui-styling`: generic palettes / shadcn. Fight the brand lock, repo does not use shadcn.
- `logo-design`, `brandkit`, `banner-design`, `design` (logo generation): blocked by the brand lock.
- Figma, Vercel deploy, GitHub/CI, Ruflo/AgentDB/swarm/v3 internals, slides, diagrams: not UI work.

## Order of screens (user side)
1. Home `/`  2. Search `/cari` + vendor card  3. Vendor detail `/vendor/:id` + Book sheet  4. My Event `/majlis` (planner, wizard, tabung, kad)  5. Messages `/mesej`  6. Login / Sign up `/masuk` `/daftar`  7. Account `/akaun`, Notifications
