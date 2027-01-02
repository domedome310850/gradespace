## 2027-01-02 — Claude: secure email sign-in, ready to go live (not deployed)

- Merges PR #54 (scan quota, end of email-only access) into current `main` and ships `GS_WEB.otp: true`. **Do not merge before `docs/secure-signin.md` steps 1–3.**
- `public/index.html`: asks “did you mean …?” before sending a code to a near miss of a common email domain (the student can keep their own address); separate message when too many codes were requested; a session that ends elsewhere closes the account and keeps the local copy. TH/EN.
- `supabase/migrations/20261129_end_email_only_access.sql` (still **not applied**): `gs_exam_device` now takes the email from the verified session instead of the request, same signature; the inner `gs_room_data.device_exam` is no longer callable directly.
- `docs/secure-signin.md`: checklist corrected — the code must be in the *Confirm sign up* template too, because Supabase uses it for an address’s first sign-in.
- Tests: full `npm test` passes locally in Chromium, incl. new OTP cases; non-sign-in runs force the old email-only mode. SQL checks pass on local Postgres 16 (`tests/sql/`). `public/sw.js`: cache v29. No live database, function or website change.

## 2026-12-29 — Claude: simulator never “secured” without max scores; backup in Settings

- `public/index.html`: `Calc.requiredScore` returns a new `nomax` status when any pending item with weight has no max score (e.g. the 30/40/20/10 template). Before, a null max made the needed score 0, so the simulator said every grade was secured even when the same panel predicted F. The simulator now asks for the missing max scores, prefers an item that has a max as the default “solve for”, and shows a hint instead of a slider for items without one. Thai and English.
- `public/index.html`: new “Your data” section in Settings with Export backup (JSON), Export grades (CSV) and Import backup, wiring the existing `exportJSON`, `exportCSV` and `importData` (confirm + undo) that had no UI. Explains that guest data lives only in this browser.
- `tests/smoke.mjs`: `runMissingMaxAndBackup` (th 390, en 1280): no secured claim, max-score prompt, slider hints, backup download name, import replaces with confirmation, invalid file rejected, no overflow. `public/sw.js`: cache v28.
- Checked locally: inline scripts parse, `academic.mjs`, `planning.mjs`, `tu-catalog.mjs` pass, and a node check of `Calc.requiredScore`. Browser smoke could not run here (no Chromium); CI pending. No data, schema or sign-in changes.

## 2026-12-21 — ChatGPT: reported semester GPA and reverse grade analysis

- `public/index.html`: optional reported semester GPA in the semester editor, with bilingual dashboard/GPA/year views and term trend. GPA and course-grade evidence stay separate; GPAX and earned credits still come from recorded grades. Migrate the exact temporary reported-GPA semester-label convention on load. No schema change or real student course-grade changes.
- `public/planning-core.js`: exact two-decimal credit-weighted grade combination solver; fixed recorded grades, editable allowed-grade assumptions, feasible label per course, exact count and per-label count bounds, up to 20 sample combinations, bounded work and explicit no-match/invalid responses. No probability or inferred official letter grades.
- `tests/planning.mjs`, `tests/smoke.mjs`: weighted and rounding-boundary oracle, known/unknown grades, S/U and W exclusion, bilingual mobile/desktop edit and calculation, legacy annotation normalization. `public/sw.js`: cache v27.

## 2026-12-18 — ChatGPT: confirm course weights over 100%

- `public/index.html`: per-course approval of the exact overweight total in assessment/category editors and in course details for existing/imported data. Changes to the total invalidate approval; cancel/undo supported. Treat approved totals as 100-point base plus extra credit (e.g. 150% = 100% + 50% bonus); never rescale grade thresholds. Unconfirmed totals pause automated grades/targets; official grades unchanged. Raw scores above their own max still require explicit extra credit.
- `public/planning-core.js`: advanced policy accepts approved totals and adds independent bonus only once. `tests/planning.mjs`, `tests/smoke.mjs`: regression coverage for calculations, GPA, confirmation/cancellation/revoke/changed totals and 320px modal. `public/sw.js`: cache v26.
- Optional approval is saved in course JSON; no database migration. Losing it via an old client safely requires reconfirmation. No student scores or official grades are changed.

## 2026-12-18 — ChatGPT: concise grade status and mobile course detail

- `public/index.html`: shorten post-final reminders in Thai and English; separate course title/grade, metadata, exam schedule and actions, with two-column score summary and reflowed assessment cards on mobile. Keep grade recording, all existing scores and other course actions unchanged.
- `tests/smoke.mjs`: exercise the shorter reminder and mobile course detail at 320, 390 and 600px; `public/sw.js`: cache v25. Browser CI and owner approval required before merging/deploying.

## 2026-11-29 — ChatGPT: preserve campus during new-account signup

- `public/index.html`: pass selected campus explicitly into email and OTP login, retain pending campus while account load retries, and honor the chosen campus for new accounts without importing guest records from a different campus. Existing account campus and archived records remain protected.
- `tests/smoke.mjs`: regression cases for both campus selections with opposite-campus guest history. `public/sw.js`: cache v24. Browser CI pending; live clean-browser failure has not been reproduced. No database changes or relabeling existing accounts.

## 2026-11-29 — ChatGPT: CU/TU semester-first onboarding prototype

- Added `docs/prototype/gradespace-semester-flow.html`, a standalone design prototype with mock data. Shared CU/TU flow: select semester, add required courses together or manually/with AI, enter official historical grades or current assessment scores, and review mock AI imports. Preserve existing campus branding and AI copy-paste workflow. No production, database, authentication or calculation code changes.
- Prototype is Thai/light-mode only; course examples and AI response format are illustrative, not official curriculum or production import contracts. JavaScript syntax passed `node --check`; local browser navigation was blocked and full app smoke tests could not be run. Integration, bilingual UI, real-data validation and CI remain open.

## 2026-11-29 — Claude: lock down scan costs and prepare end of email-only access
- `gs-scan`: every scan takes quota from new service-role-only `gs_scan_take` (per verified user, per hashed IP,
  and a daily total; env `SCAN_DAILY_USER/IP/TOTAL`, `SCAN_REQUIRE_AUTH`). Refuses to scan if the quota check fails.
  GET no longer says which AI provider is set; upstream error text is logged, not returned.
- Website: scans send the verified session token when signed in with a code; new bilingual `scan.err.quota` /
  `scan.err.signin`; `GradeSpace.openModal`/`t` exposed for tests; SW cache v24.
- Migrations (not applied): `20261129_scan_quota.sql` (apply now, before deploying gs-scan) and
  `20261129_end_email_only_access.sql` (revokes email-only RPCs from anon; apply only after OTP sign-in is live).
- Tests: `tests/sql/lockdown.*` (13 checks), smoke OTP run now checks scan auth header and quota message.
- Files: supabase/functions/gs-scan/index.ts, supabase/migrations/20261129_*.sql, public/index.html, public/sw.js,
  tests/smoke.mjs, tests/sql/*, docs/secure-signin.md, AGENTS.md.

## 2026-11-26 — ChatGPT: course-local grade recording reminder

- `public/index.html`: remove the dashboard-wide completed-course banner. Show a bilingual completed-score reminder and direct official-grade action within each calculated course card, in both course grids. Existing official-grade dialog and calculation unchanged. Browser CI pending.

## 2026-11-26 — ChatGPT: icon-only topbar theme switch

- `public/index.html`: replace desktop/tablet Light/Dark text with existing sun/moon SVG icons, preserving localized accessible names, tooltips and selected state. Language and settings switches unchanged. Browser CI pending.

## 2026-11-26 — ChatGPT: concise course deletion confirmation

- Course deletion confirmation button uses ยืนยัน / Confirm; cancellation, warning, deletion and GPA behavior unchanged. Smoke assertion added; CI pending.

## 2026-11-26 — ChatGPT: delete courses directly from cards

- Course cards in both campus spaces now have a trash button beside View Details. Existing confirmed deletion removes only the selected course and linked assessments/categories, with undo. Confirmation explains GPA/GPAX exclusion. Added bilingual UI smoke coverage for cancel, confirm, linked records and both GPA modes. Browser CI pending; no storage schema changes.

## 2026-11-26 — ChatGPT: correct TU AI circle colors

- Owner clarified: deep red circle (#8C1D2C), yellow symbol (#FFD13F), not the reverse. Updated mobile AI and desktop FAB, smoke assertion, cache v21. CU and sidebar AI unchanged; CI pending.

## 2026-11-26 — ChatGPT: fresh Chula two-tone identity

- CU uses rich campus pink (#A71D5D) for primary actions, fresh petal pink (#F4A5C9) with deep pink glyph for circular AI, and pink details for active navigation and GPA. Sidebar AI retains white label/icon with a richer pink background. Neutral surfaces/status cards and original logos remain; TU yellow/red AI refinement unchanged. Smoke assertions and cache v20. Device review/CI pending.

## 2026-11-26 — ChatGPT: refine AI shortcut highlights

- TU AI circle/mobile and desktop FAB: yellow fill (#FFD13F) and deep red glyph (#8C1D2C). Both CU/TU sidebar AI rows use white text and icon with a campus-tinted highlight background, no colored outline. Updated browser checks and cache v19. CI and device visual review pending; no data changes.

## 2026-11-26 — ChatGPT: distinct Thammasat deep red and academic gold

- `public/index.html`: TU primary buttons and AI shortcut use deep red (#8C1D2C); gold accents in TU suffix, selected navigation, AI icon, GPA hero top accent and academic progress. TU mark keeps its original G and yellow dot but uses deeper red gradient. Dark mode uses readable gold text, with neutral shared surfaces; CU palette unchanged. Scope overrides to TU and clear them on switch. `tests/smoke.mjs`: updated TU palette and logo assertions. `public/sw.js`: v18. Static contrast checked; CI and device visual review pending. No auth or grade data changes.

## 2026-11-26 — ChatGPT: muted CU pink and standardized English course titles

- `public/index.html`: replace bright CU pink with dusty rose, keep primary actions neutral and both logo SVGs unchanged; warm charcoal dark palette, neutral status banners and GPA cards, muted priority cues and AI shortcut. English course names now resolve by enrollment-scoped CU Reg or active university catalog, independent of interface language; unknown names fall back to saved text. No new data/auth migrations or stored-name rewrites. `public/manifest.webmanifest`: neutral system bar (installed Android may retain prior manifest until refreshed). `public/sw.js`: cache v17. `tests/smoke.mjs`: updated palette and course-name checks. Browser CI and actual device visual review pending.

## 2026-11-26 — ChatGPT: shared neutral campus UI

- `public/index.html`: neutral surfaces and shared chart/status colors; campus accents limited to actions, active navigation and campus suffix. GradeSpace wordmark is neutral, original CU/TU SVG logos unchanged. GPA hero uses neutral card; AI shortcut uses solid accent. Dark mode retains readable campus accents. `tests/smoke.mjs`: updated branding and palette assertions; `public/sw.js`: cache v16. Browser CI and visual verification pending; no merge/deploy or data/auth changes.

## 2026-11-26 — Refine CU wordmark pink tones

- Space uses the previous CU accent pink in light/dark mode; CU uses a deeper, university-inspired pink with a contrast-conscious dark variant. Restore TU red-gradient icon, white G and yellow dot; keep TU wordmark colors unchanged. CI pending.

## 2026-11-26 — TU logo color refinement

- Swap TU wordmark colors: yellow/gold Space and red TU. Yellow icon with red G and dot. Preserve contrast-aware light/dark variants and CU branding. Browser assertions added; CI pending.

## 2026-11-26 — Campus wordmark refinements

- CU/TU now use the same type size and weight as GradeSpace without a badge. TU Space is red and TU is golden yellow, adjusted for light/dark contrast. Tighten AI instructions on 320px screens after CI identified English overflow. New wordmark smoke assertions; CI pending.

## 2026-11-26 — ChatGPT: university branding and natural AI speech

- GradeSpace CU uses a pink identity; GradeSpace TU uses red and yellow. Campus suffix and logo switch on sign-in selection and active workspace, including mobile topbar and page title. Keep existing university-level selection, data separation and account flow. Casual TH/EN AI examples and prompt instructions resolve nicknames only when unambiguous; ask before guessing. Smoke checks for branding and examples; CI pending.

## 2026-11-26 — ChatGPT: make external AI import instructions actionable

- Show three concrete import examples (registered courses, assignments and weights, scores) with image sources and sample phrases for voice/text. Explain instructions must be pasted into the external AI chat, and its full answer pasted back for review. Compact provider buttons under explicit copy-and-open heading; retain privacy notice and add image redaction guidance. Responsive examples and smoke assertions; existing import protocol and copy-before-open preserved. CI pending.

## 2026-11-26 — ChatGPT: compact GPA and recommended AI UI

- Give GPA metrics and what-if card 20px (16px on phones) separation. Highlight the permanent desktop AI menu using the institution accent. Promote the external AI import as recommended; use short heading, separate provider line and concise bilingual instructions. Shorten GPA, course and AI copy without clipping safety or review information. Extend smoke checks for spacing and AI entry at 320/768/1024px. CI pending.

## 2026-11-26 — ChatGPT: unify AI entry points

- Add permanent AI menu after GPA in the desktop sidebar; hiding the floating shortcut never removes sidebar access. Replace the standalone course screenshot shortcut with Add with AI, including the empty course state. Explain screenshot, voice and text import and distinguish external AI from direct in-app scanning. Preserve selected semester through the AI hub and external AI review. Existing mobile AI navigation and scanning remain. Browser smoke coverage added; CI pending.

## 2026-11-26 — Claude: fix “Copy & open” not copying

- Tapping ChatGPT/Gemini/Claude opened the AI before the async clipboard write finished, so the browser refused it (page no longer focused). Now `AskAiModal` copies synchronously first (`execCommand` on a hidden textarea), falls back to `navigator.clipboard`, and only then opens the AI; if both fail it shows the text to copy by hand. Smoke test taps Gemini and checks the copy happened before opening. Files: `public/index.html`, `tests/smoke.mjs`.

## 2026-11-26 — Claude: “Add with your own AI” (ChatGPT, Gemini, Claude) reads screenshots/voice/text

- The copy-paste bridge (`AskAiModal`) now brings data *in*: one tap copies an instruction and opens ChatGPT, Gemini or Claude (each with its site icon, loaded live). The student sends a screenshot, voice message or text (“got 24/30 in the midterm”, “new course 2603111”, “30% midterm, 40% final”); the AI answers with a ```gradespace block in the scanner's shape; pasting it opens the scan review (`ScanModal` `props.preset`) where every course, item and score is approved before `Scan.apply`. New courses and items can now be added this way. Old ```gradespace-scores answers still parse.
- Only course codes, names, item names, weights and full marks are copied out (no scores, email or ID).
- Files: `public/index.html`, `tests/smoke.mjs`, `AGENTS.md`.

## 2026-11-26 — ChatGPT: fix course selection in a fresh TU workspace

- The previous TU picker required an existing semester and silently disabled course selection for a new university space. Allow selecting courses and creating the first year/semester directly in the picker, with explicit year and term, saving both atomically on Add. Keep selections across term choice, existing records intact, and make the empty-state CTA match course-first search. Extended browser tests now create the initial term via real UI; fix false-positive Chula-modal matcher and exercise actual language controls after account load. No deploy until CI passes.

## 2026-11-26 — ChatGPT: restore direct language and theme controls on wide screens

- Place TH/EN and light/dark segments directly left of profile at viewport widths 768px and above (including portrait iPad). Phone layout and existing settings retained. Controls use the same saved settings for both universities; no data or authentication changes. Add desktop/tablet interaction and overflow checks; CI pending.

## 2026-11-26 — ChatGPT: simplify TU course-first picker

- Redesign `TuPlanModal`: default searchable course catalog, full Thai/English subject names, faculty groups first and GenEd last, no horizontal scrolling, compact term/program controls, readable selectable rows, persistent cross-search selection and sticky add summary. Optional guided sample plan is separate; remove registration/long reference material from picker. Manual recording does not require verified prerequisites or permission; existing duplicate/retake protections retained. No data migrations or changes to CU picker. Browser tests extended, CI pending.

## 2026-11-26 — ChatGPT: re-audit TBS and simplify course selection

- Add major/semester guided picker, explicit named-course batch selection, separate alternatives/open slots, term-credit summary, scoped 2/2569 MK412/FN494 amendment and tests. No registration claims; full PDF field verification and live REG remain open. See `docs/tu-guided-picker-audit.md`.

## 2026-11-26 — ChatGPT: restore CU ID edit action and stable browser selector

- Preserve the existing CU-specific edit label, use the TU-specific label in TU, add a stable test ID, and keep the end-to-end ID edit and exam-room assertions. Also assert the updated CU account ID appears in Settings. Earlier browser run stopped at the outdated label selector; full CI still required.

## 2026-11-26 — ChatGPT: fix legacy shared catalog scope regression

- Previous draft browser CI timed out at the first CU exam room display. SharedCatalog is outside the app IIFE: its newly added calls to private isCU were out of scope. Use explicit state at all shared-section/policy calls; remain fail-closed for TU. Add source checks and a TU ID non-persistence assertion. Browser CI must be green before deploy.

## 2026-11-26 — ChatGPT: account student IDs and safe university shortcut

- Show current-university student ID in profile/account menu/settings. CU uses the existing device-scoped exam profile; TU optional 10-digit self-reported ID is stored in sessionStorage only and cleared on logout. Never mix IDs, grade JSON, score mirrors, or CU exam RPC.
- Alt+Shift+T and profile button switch only the signed-in user's own university space with existing confirmation; no admin bypass or hardcoded secrets. Verified admin role remains blocked by legacy email-only authentication.
- Added TU synthetic-ID smoke checks; CI pending.

## 2026-11-26 — ChatGPT: TBS academic advisory, TU palette, profile sign-out

- Add source-scoped advisory audit and simple prerequisite checks in `public/academic-core.js`; dashboard with per-university saved academic profile, provisional credit allocation, prioritized missing-course suggestions, graduation checklist and warnings. Unknown rules require manual review; no enrollment or degree certification.
- Strong TU red/gold palette, direct sign-out from profile and desktop account menu using existing save-before-sign-out confirmation. CU data and theme remain separate.
- Cache the new module and add advisory and browser regression tests. Browser CI pending; detailed curriculum verification and live REG remain out of scope.

## 2026-11-26 — ChatGPT: align TU planner with TBS registration and curriculum rules

- `public/index.html`: source-backed registration guide, 11 track-specific required-course checklists, major elective baskets, provisional course types, retake planning for recorded F/U/W or low grades in selected required-major courses, and fail-closed legacy shared Chula schedule/policy isolation. No auto-registration, grade or graduation decisions.
- `docs/tu-registration-workflow.md`, `tests/tu-catalog.mjs`, `AGENTS.md`: scope, workflow, remaining audit and regression checks.

## 2026-11-26 — ChatGPT: full 408-page visual overview and deeper curriculum validation

- 15 missing Thai course records (including seven 1.5-credit entries), nine additional prerequisite keys, source-backed track elective quotas and major-grade rules. Flag two additional printed plan anomalies after 99 table sum checks. No automatic enrollment or grade application.
- Document distinction between all-page visual overview and remaining individual-field verification.

## 2026-11-26 — ChatGPT: recover multi-slot TBS final-exam references from uploaded PDFs

- Add 40 section references from five visually checked pages, preserving curriculum code pairs and flagging three weekday/date conflicts. No automatic calendar use.

## 2026-11-26 — ChatGPT: verify uploaded TBS PDF discrepancies and registrar calendars

- Preserve printed and row-sum credits for IB, document source-confirmed IT/RB discrepancies; correct RB313 page and curriculum scope, verify RB211 weights. Add regular TU calendar reference for 2569–2570 from four visual pages. No automatic grading or calendar mutation.
- Record ZIP inventory, partial visual audit and remaining tasks in documentation and tests.

## 2026-11-26 — ChatGPT: discover IBMP grade ranges and FN201 syllabus lead

- `public/index.html`: four historical official IBMP syllabus grade-range references, three with complete weights; FN201 third-party source explicitly labeled unverified and norm-referenced. No automatic grade policies. `tests/tu-catalog.mjs`, `docs/tu-public-data.md`: provenance and checks. PDF images and CI still pending.

## 2026-11-26 — ChatGPT: TBS semester plans and schedule/assessment references

- `public/index.html`: 12 source-scoped semester plans, 395 conservative schedule references, two additional historical TBS syllabi; no automatic application to grades, calendars or saved data. Distinguish curriculum code pairs, section/group, tentative and final notice.
- `tests/tu-catalog.mjs` and `docs/tu-public-data.md`: source scope and integrity checks. Visual review incomplete, CI pending.

## 2026-11-26 — ChatGPT: TBS Thai prerequisite references and required internships

- `public/index.html`: recover 3 internship course rows, 210 source-scoped Thai-program prerequisites, flag mismatched credits. All captured required/core codes have metadata. No automatic rules or student data changes.
- `tests/tu-catalog.mjs` and `docs/tu-public-data.md`: updated integrity checks and source scope.

## 2026-11-26 — ChatGPT: TBS Thai bilingual course catalog

- `public/index.html`: 294 Thai 2566 course records from official degree curriculum documents; 96 additional distinct codes, Thai code lookup and Thai/BBA picker selector, source references. Preserve existing data and credits. No automated grading or schedules.
- `tests/tu-catalog.mjs`, `docs/tu-public-data.md`: catalog checks, provenance and known gaps. Visual source verification/CI pending.

## 2026-11-26 — ChatGPT: prioritize TBS Thai curriculum and assessment sources

- `public/index.html`: Thai 2566 degree-audit reference for all eight majors, including track choices, GenEd alternatives and official source links; RB211 historical grading weights only (no fabricated cutoffs). No graduation claims or student state changes.
- `tests/tu-catalog.mjs`: verify credit sums, track counts and absent cutoffs; `docs/tu-public-data.md`: source scope. Browser tests and full visual verification pending.

## 2026-11-26 — ChatGPT: expand TU public academic catalog and syllabus references

- `public/index.html`: 229 GenEd 2566 rows and 208 BBA 2023 rows from official TU sources; 429 unique catalog codes including three social-administration syllabi. Expand picker prefixes, deduplicate GenEd overlap, expose prerequisites and section/term-scoped syllabus score weights and grade floors as reference only. No automatic grading or student data changes. Note 2570 curriculum is different.
- `docs/tu-public-data.md`: provenance, limitations, and next steps. `tests/tu-catalog.mjs` and `tests/package.json`: catalog integrity tests. Full visual PDF verification, CI, Reg TU sync, and deployment pending.

## 2026-11-26 — Claude (claude.ai): bring back a university space that was put aside by mistake

- `public/index.html`: one account was found with the Chula label active, an empty current space, and all its Chula data (14 courses, 47 items, years, terms) stored under `settings.spaces.cu` (put aside when switching to Thammasat, then only the label went back). Nothing was lost. `Store.normalize` now runs `healSpace`: if the active university's stored space holds data and the current space is empty, it is brought back (nothing merged or deleted). `switchSpace` never puts an empty space over a stored one with data, and if both hold data the older one is kept as `spaces['<uni>-<savedAt>']`. `window.GradeSpace` exposes `Store` and `switchSpace` for tests.
- `tests/smoke.mjs`: a stored Chula space comes back on load; switching from an empty space keeps the stored one.

## 2026-11-26 — Claude (claude.ai): what-if grades, phone one-row layouts, plain AI menu, Thammasat picker

- `public/index.html`:
  - **What-if grades** (`WhatIfCard` on the GPA page; link “ลองสมมติเกรด” on the overview; command menu): pick a letter for each in-progress course this term and see term GPA and GPAX at once; “I want 2.50” (term or GPAX) suggests up to four grade sets (`whatIfSolve`: same grade everywhere, fewest changes from now, high-credit first, all-in on a few), never above what a course can still reach under its cut-offs. S/U courses don’t count. Nothing is saved.
  - **Phone layouts:** overview term picker + Add course + Quick score on one row (`.dash-bar`), facts line shortened to one row, next-term actions scroll in one row; Courses page buttons on one row (Add / By major / scan icon) and term filter + search on one row; GPA tiles: GPAX full width then 2×2. Removed the rectangle around the centre AI button.
  - **AI menu** (`AiHubModal`) redone as a plain list like Settings: Ask ChatGPT/Claude (copy-paste), @GradeSpace in ChatGPT and Claude (coming soon), then scan / paste / quick score.
  - **Thammasat:** in a TU space the Chula major/year plan windows (`plan`, `studyplan`) are replaced by `TuPlanModal` (GenEd groups 1–5 and TBS subject groups; tick and add to a term). The sign-in screen’s university choice now only applies when the student actually picks it, and it switches to that university’s space after the account loads (same email, separate spaces) — fixes landing in the Chula space after choosing Thammasat.
- `tests/smoke.mjs`: what-if (best vs worst grades, a suggested set reaches 2.50, saved grades unchanged); TU “By major” opens the TU picker and adds AC201.
- Not yet: year-by-year study plans for Thammasat majors.

## 2026-11-26 — Claude (claude.ai): ask your own AI by copy-paste (free plans)

- `public/index.html`: most students use free ChatGPT, which can’t add custom connectors, so until GradeSpace is in ChatGPT’s directory there is a copy-paste bridge (`AskAiModal`, modal `askAi`; card in the AI hub and a command-menu item). Step 1 copies this term’s courses/items/scores as JSON plus rules (score null ≠ 0, never invent; answer new scores in a ```gradespace-scores block) and opens ChatGPT or Claude; no email or student ID is included. Step 2 parses the pasted answer (`parseAskAi`), matches only existing courses/items, shows each row to approve (unknown course/item or impossible score is skipped), and saves with undo. TH/EN.
- `tests/smoke.mjs`: copied text has course data and no email/student ID; a pasted answer with one real and one invented item saves only the real one and creates nothing.

## 2026-11-26 — Claude (claude.ai): GradeSpace as the bridge to your own AI (no built-in chat)

- `public/index.html`: owner decided GradeSpace should not have its own AI; it connects the student’s own ChatGPT/Claude to their grades. Removed the local chat (`ChatBrain`, `ChatModal`). The AI button (centre of the phone bar, floating button on desktop) now opens `AiHubModal` (“AI ของคุณ”): first the ChatGPT (`@GradeSpace`) / Claude connector card (coming soon, explains the bridge and that every change is approved in GradeSpace), then the in-site tools (screenshot scan, paste, quick score). First-visit bubble reworded. TH/EN.
- `tests/smoke.mjs`: AI hub shows the connect card with ChatGPT and Claude, no chat box, and 3 tools.
- Next (needs owner steps): secure sign-in live (PR #25 checklist) → Supabase OAuth 2.1 server + consent page → MCP server for ChatGPT/Claude. Using the student’s ChatGPT plan *inside* GradeSpace (“Sign in with ChatGPT” plan usage) needs OpenAI partner approval; fallback would be the student’s own API key.

## 2026-11-26 — Claude (claude.ai): one space per university

- `public/index.html`: choosing a university now switches to that university’s own space. `switchSpace` / `applyUni` move the current `years`, `semesters`, `courses`, `categories`, `assessments` (and `currentSemesterId`, `studyPlan`, `genEdRequired`, `plannedCredits`, `targetCGPA`) into `settings.spaces[<old>]` and bring back `settings.spaces[<new>]` or an empty space. Kept inside `settings` because every copy of the site (`normalize`) and `gs_save` keep unknown settings keys; nothing is deleted. Switching with courses asks first (“your N courses are kept aside, not deleted”). A university picked on the sign-in screen applies quietly. TH/EN.
- `tests/smoke.mjs`: TU sign-in starts an empty TU space with the Chula courses kept aside; switch TU → CU → TU restores each space exactly, with no course leaking between them.

## 2026-11-26 — Claude (claude.ai): secure sign-in step 1 (one-time email code), switched off

- `supabase/migrations/20261126_verified_email_signin.sql` (**not applied**): adds `gradespace_by_email.verified_at`; `gs_me_load` / `gs_me_save` for signed-in Supabase Auth users (email taken from the confirmed session, `authenticated` only); `gs_save_core` shares the existing save logic (daily backup, course keep-list); `gs_load` / `gs_save` refuse rows already verified. No data copied, renamed or removed; rollback block included. Checked on local Postgres 16 with `tests/sql/verified-signin.*` (anon/unconfirmed/no-session refused, keep-list and backup kept, email-only blocked only for verified rows).
- `public/index.html`: `GS_WEB.otp` switch (default **false**, so the live site is unchanged). When on: sign-in sends a code and verifies it (`signInWithOtp` / `verifyOtp`), session persists, a remembered email only pre-fills the form, storage uses `gs_me_*` (`makeEmailStore(…, verified)`), sign-out also ends the Supabase session. Resend after 60 s, change-email link, numeric code field with one-time-code autofill. TH/EN.
- `tests/smoke.mjs`: OTP run (390/1280): remembered email doesn’t open the account, wrong code rejected, right code opens it via `gs_me_load` only, session survives reload. All earlier runs unchanged.
- `docs/secure-signin.md`: how it works + owner checklist (custom SMTP, email template with `{{ .Token }}`, apply migration, flip `otp`).

## 2026-11-26 — Claude (claude.ai): AI chat in the centre of the bottom bar; Help + Feedback merged

- `public/index.html`: new `ChatModal` (modal `chat`) with a local engine `ChatBrain`: answers GPA, “what do I need for an A in X” (uses `Calc.requiredExamAverage`/`requiredAverage`, refuses when no cut-offs), upcoming exams, work due in 14 days, and records typed scores (“HW5 econ 4/5”) only after a confirm card (saved with undo). It never creates courses or assessments; unmatched names get a pick list. Runs on the student’s data in the browser; nothing is sent to an AI service. Quick actions (scan, paste, quick score) sit at the top of the chat. Phones: raised AI button in the middle of the bottom bar (Overview · Courses · **AI** · GPA · You); Simulator moved under You; the floating button is desktop-only and the first-visit bubble points at the centre button on phones. Help and Feedback are one page with two tabs (`HelpHub`, `#help` / `#feedback`). New icon `send`. TH/EN.
- `tests/smoke.mjs`: 5 bottom-bar items incl. centre AI; chat GPA answer, confirmed score save, refuses to invent “Quiz 99”, need-for-grade answer; desktop FAB only. Local: planning 40; smoke CU 6 runs + TU 4 runs pass.
- AI sheet now opens with a “Use GradeSpace from ChatGPT or Claude — coming soon” card (owner asked for it first); GradeSpace’s own chat sits below. Owner decided (2026-11-26) the real connector waits for secure sign-in (OAuth), so the card explains that and has no working button yet.
- Not done: free-form LLM answers. Needs a new edge function that would send a student’s grades to Gemini/Claude — waiting for the owner’s decision.

## 2026-11-26 — Claude (claude.ai): Thammasat grading rules + database check

- `public/index.html`: checked against Thammasat’s undergraduate regulation 2568 (db.legal.tu.ac.th/05010201-01). Letter points A–F already matched. Added for TU: result letters ACC / EXE / AUD (no GPA; ACC earns credits; added to `outcomes` only when a student switches to Thammasat, never removed); “Thammasat rules check” card on the GPA page (`TuRulesCard`: standing at GPAX 2.00 / 1.50, honours 3.50 with no grade below C / 3.25, F/U or repeated course blocks honours, term load above 22 credits or 6 in summer). GPA display now rounds half-up at the 3rd decimal (ข้อ 48; also fixes float cases like 1.005 → 1.01) for every university. TU wording overrides via `key@tu` in I18N (no MyCourseVille mentions for TU). TH/EN.
- Database (read-only check, nothing changed): 12 saved students, all Chula course codes, none with `settings.institution`; outcomes in use I/S/U/W; live `gs_save` keep-list matches `supabase/schema.sql`. `reg_offerings` / `gened_courses` are Chula-only and are not queried in TU mode. No migration needed: `institution` lives in the settings JSON, which `normalize` and `gs_save` keep as is.
- `tests/smoke.mjs`: TU rules card, TU outcomes present, half-up rounding.

## 2026-11-26 — Claude (claude.ai): Thammasat University support

- `public/index.html`: new optional `settings.institution` (`'cu'` | `'tu'`; empty = Chula, so existing students see no change). University picker on the sign-in screen (Chula student-ID field only for Chula), in Settings → profile and on the You page (`UniPicker`, `setUni`, `uniOf`, `isCU`). For Thammasat: course search/autocomplete uses a TU catalog (TU GenEd 2566, 52 courses in 5 groups, plus 21 TBS BBA 2023 courses from PR #19); “Choose GenEd” opens a TU GenEd picker (`TuGenEdModal`, modal `tuGened`); Reg Chula sync, Chula GenEd, CBS study plans and exam-room lookups are off (no `gs_reg_*` / `gs_exam_device` calls); the assistant’s paste item is relabelled generically; a note explains TU exam dates are entered on Midterm/Final items; red/gold accent with contrast correction (helpers adapted from PR #18). Grade scale unchanged — TU’s A–F points match (ข้อบังคับ มธ. ว่าด้วยการศึกษาระดับปริญญาตรี 2568). TH/EN strings. No database or backend change.
- `tests/smoke.mjs`: TU run (TH/EN × 390/1280): sign-in without student ID, institution saved, theme applied, no Chula RPCs, no study-plan card, TU GenEd list ≥ 50, add TU101 as 3-credit GenEd, TU catalog search. Local run: planning 40 passed; CU smoke unchanged and TU smoke pass, no errors or overflow.
- Not done: automatic TU class/exam schedule sync (see AGENTS Open work); TU faculty study plans.

## 2026-11-26 — Claude (claude.ai): YouTube-style navigation

- `public/index.html`: phone bottom bar cut from 7 tabs to 5 (Overview, Courses, Simulator, GPA, You). New “You/ฉัน” page (`#me`, `MePage`) holds the account card, language and theme switches and links to Years & semesters, Feedback, Help and Settings; the tab stays highlighted on those pages. Desktop sidebar grouped into main / Tools / More with labels. Search moved back to the top bar on every page (wide pill on desktop, icon on phones) instead of only beside the semester picker; the avatar menu stays on desktop and is replaced by the You tab on phones. New icons `globe`, `chevronRight`. TH/EN strings. No data or backend changes.
- `tests/smoke.mjs`: 5-tab bottom bar, You page (language switch, links), sidebar groups, top-bar search; `#me` added to the page sweep. Local run: planning 40 passed; smoke TH/EN × 390/1280/1800 px, 16 pages, no errors or overflow.

## 2026-11-25 — Claude (claude.ai): declutter top bar, floating AI button, search beside semester

- `public/index.html`: top bar now holds only the logo (phones) and an account menu; language, theme, save status and Settings moved into that menu (status shown as a dot on the avatar). Logo no longer renders black on phones (each logo SVG gets its own gradient id; the hidden sidebar copy broke the shared one). AI assistant moved from the top bar to a floating button bottom-right (✕ hides it for the session) with a one-time intro bubble (`gradespace.aifab.intro`). Search moved next to “Viewing semester” on the overview (Ctrl/⌘K still works) and matches Thai and English labels. Removed the “what’s new” card and the overview Scan button (both duplicated the assistant). New sparkle icon. TH/EN strings. No data, backend or login changes.
- `tests/smoke.mjs`: account menu (open, switch language, Escape), unique logo gradients, intro bubble → assistant, search button and bilingual search. Local run: planning 40 passed; smoke TH/EN × 390/1280/1800 px, no errors or overflow.

## 2026-11-25 — Claude (claude.ai): AI assistant button, Ctrl/⌘K search, “what’s new” card

- `public/index.html`: topbar gets a search box (Ctrl+K / ⌘K) and a “ผู้ช่วย AI / AI assistant” button (icon-only under 900px). New modals `assistant` (one place for screenshot scan, paste from MCV, quick score — reuses the existing `scan`/`paste`/`quick` flows; voice/chat marked “coming soon”) and `cmd` (search pages, actions and courses, arrow keys + Enter). Dismissible “what’s new” card on the overview (localStorage `gradespace.whatsnew` = `2026-11-ai-cmdk`). New icons `search`, `spark`; CSS before `.thumb-badge`; all strings in TH and EN. No data, backend or login changes. GPA term/GPAX tiles were already side by side, so unchanged.
- `tests/smoke.mjs`: checks the card, the assistant popup (3 actions, Escape closes), Ctrl+K → course jump, and dismissing the card. Local run: planning 40 passed; smoke TH/EN × 390/1280/1800 px, 15 pages each, no errors or overflow.

## 2026-11-25 — Claude (claude.ai): GradeSpace Connect plan (docs only)

- `docs/grade-space-connect-roadmap.md`: feasibility of ChatGPT Apps SDK / Claude connectors / MCP Apps (checked against official docs 2026-11-25), PRD, journey, architecture, security, cost comparison, CONNECT-01…18 roadmap, submission checklist, testing strategy, open questions (Claude Free-plan connector access and directory eligibility conflict between official pages).
- `docs/integrations/universal-import-schema.json`: Universal Import JSON Schema v1 draft (null ≠ 0, stated-only weights, total-row flag, source refs); example and negative cases validated with Ajv 2020.
- `docs/integrations/mcp-tools.md`: Read / Calculate / Prepare / Confirm tool spec and MCP Apps UI resources.
- `docs/prototype/gradespace-v2-prototype.html`: standalone clickable prototype (20 screens, CU/CBS/TU themes, TH/EN, light/dark, simulated voice flow, bulk review, Connected AI). Built on the production stylesheet from `public/index.html` (ee506bb) and the original 8-item menu; new features live in buttons/popups, a ⌘K command menu and a dismissible “what’s new” card. Sample data only. Playwright: 20 routes × TH/EN × light/dark × 360/1280 px, no errors or overflow.
- Status Planned / Deferred Implementation. No runtime, database, deployment or authentication changes.

## 2026-11-24 — ChatGPT: Overview action hub redesign

- `public/index.html`: unify planning modules into one actionable hub with an emphasized first recommendation, colored day counters and concise target/exam score explanations. Keep top three by default, explicit completed-course summary and smaller GPA/alerts tiles; remove duplicated export action (calendar retains export). Differentiate exam urgency by time and score pressure; hide finished/fully graded courses from study recommendations. Thai and English.
- `tests/smoke.mjs`, `.github/workflows/gradespace-browser-smoke.yml`: retain 180px mini-card size limit; test completed ungraded exam and generate viewport screenshots for visual review. Prior PR #14 failed compactness at 390px; new CI pending. No user account data changed.

## 2026-11-24 — ChatGPT: Compact overview and exam completion flow

- `public/index.html`: replace full-width planning sections with a responsive recommendation card plus two compact GPA/reminder cards, above the detailed calendar. Semantic status colors, concise reasons, three recommendations by default, expanded view on demand, and completed finals summarized rather than ranked. GPA planner link and full reminder count. Preserve calendar history.
- Exam completion uses Bangkok dates and same-day end times, recorded scores, or independent user-controlled per-exam flags. Mark/undo from Course Detail; suppress completed exam reminders, study recommendations and upcoming ICS exports without changing assessment scores or grades. Reset manual flags when section changes. No hard-coded student/course state or login/community changes.
- `tests/planning.mjs`: 8 additional exam completion checks; all 40 planning checks executed in an isolated JS harness. `tests/smoke.mjs`: compact layout, mark/undo, calendar history, score preservation across languages and viewports; GitHub CI pending.

## 2026-11-24 — ChatGPT: Academic planning release candidate

- `docs/academic-planning-roadmap.md`: implementation, UI and acceptance plan; login and community explicitly excluded.
- `public/index.html`, `public/planning-core.js`: study priority, class score comparison, GPA bounds and reverse planner, advanced grading policies (component minimum/cap, drop-lowest for equally weighted categories, bonus, retake and rounding), scanner confirmation, local reminders and MCV paste handling. Relative grades and simulated results remain hypothetical.
- `public/manifest.webmanifest`, `public/sw.js`, `public/app-icon.svg`: installable static shell; private RPC and scan responses are not cached.
- `supabase/functions/gs-scan/index.ts`: extraction/validation of explicitly stated grading rules; production deployment not performed.
- `tests/planning.mjs`, `tests/smoke.mjs`: pure calculation and browser regression coverage. CI run 45384873158 passed at commit 082c215; added interactive tests for grade floors, class comparison, advanced policy, GPA inputs and denied/unsupported notification permission in commit 1aba3db. Verify latest CI before merging.
- Release blockers: actual device PWA install/offline and calendar reminders, live scan verification, authorized MCV API credentials, and server preservation of new optional fields when legacy clients save. No production deploy or login/community modifications.

## 2026-11-24 — ChatGPT: Confirmed minimum grades for relative grading

- `public/index.html`: optional instructor-confirmed lower bounds in the grading modal, separate from estimated scales; show reached and remaining thresholds in course cards, details and simulator without treating them as exact grades or GPA. Clear bounds on section changes. Thai/English support. Browser smoke pending; AI scan and older-client server preservation not yet implemented.

## 2026-11-22 — ChatGPT: Compact overview summary

- `public/index.html`: combine semester GPA, cumulative GPA and next-term plan into one responsive desktop row with smaller metric typography and padding. Keep GPA coverage and estimation status, study-plan editing, major selection, GenEd and full-plan access. On mobile the GPA tiles remain side by side with the plan below. Full Years-page plan remains unchanged. No data or computation changes.
- `tests/smoke.mjs`: assert three tiles share a compact desktop row and the plan wraps below the GPA tiles on mobile. Inline JavaScript syntax checked; browser CI pending.

## 2026-11-22 — ChatGPT: Personal exam schedule in the existing overview

- `public/index.html`: remove the oversized separate exam-room form. Student ID is only entered on the email-entry screen; missing-ID and account edit actions open that same screen without losing saved grades. Overview is the default route and first navigation item. Fetch device-scoped personal rooms into transient React context, keyed by entered account and courses/sections; keep grade state and score export unchanged. Personal final exam date/time/room supersede general schedule for display, course cards/details, and calendar export. Unmatched or ambiguous rooms are labeled; calendar shows all recorded exam dates independent of the six-item upcoming list. Place upcoming/calendar above course cards. Explicit shared track positions for course cards.
- `tests/smoke.mjs`: test two student IDs yield distinct dates/rooms in overview and selected calendar dates; confirm default route and navigation, absence of oversized form, and geometry of inner card elements at 1280px and 1800px. Inline JavaScript parsed; CI pending.

## 2026-11-22 — ChatGPT: Align course card content row by row

- `public/index.html`: remove the higher-specificity flex override that disabled subgrid. Share nine intrinsic row tracks across direct and drag-sort course cards: name, metadata, score bar, progress, warnings, forecast, goal, exam, and footer. Long titles and expanded forecasts remain readable, and mobile cards retain natural height.
- `tests/smoke.mjs`: vary course name lengths and check vertical alignment of each slot and card bottoms on My Courses and Dashboard. Initial CI passed mobile and all desktop tracks except the footer. Follow-up: stretch `.ccard-foot` across the shared row track and give its action buttons the same minimum height; keep the original geometry assertions unchanged. Inline JavaScript syntax checked; rerun browser CI.

## 2026-11-22 — ChatGPT: Make exam rooms immediately visible

- `public/index.html`: optional student ID at the email entry screen, saved via the existing device-scoped RPC before entering. No email verification. Existing users see the exam-room panel above the content on the default My Courses page and Dashboard; Settings retains access. No changes to grade storage or database schema.
- `tests/smoke.mjs`: exercise email + ID entry and confirm the ID field is visible in the first viewport; retain existing lookup and layout coverage. Inline JavaScript syntax checked; browser CI pending.

## 2026-11-22 — ChatGPT: Remove exam-room email verification

- Owner requested no email verification. Dashboard and Settings now accept a student ID immediately after the existing email-only login. Supabase stores the ID under that email and a random browser-specific secret; email alone cannot retrieve another browser's student ID. New browsers require entering the ID again. The grade store is unchanged.
- `gs_exam_device` supports get/save/remove/lookup; private ranges and profiles are not directly readable by browser roles. SQL tests under the anonymous role passed save/reload/match/remove and isolation between two device secrets. Updated browser smoke test; production deployment and browser test results not yet verified.

## 2026-11-22 — ChatGPT: Connect personal exam rooms to the website

- `public/index.html`: bilingual My exam rooms panel in Dashboard and Settings, isolated verified-email Supabase client, private student ID save/remove, and automatic course/section matching for semester 1/2569. Legacy email-only grade entry and saved grade data are unchanged. The ID is not included in the grade JSON or score sheet.
- `tests/smoke.mjs`: mock a verified email and exam-room response, assert saved profile and RPC payload in both languages and viewport widths. `.github/workflows/gradespace-browser-smoke.yml`: PR smoke test workflow.
- All inline JavaScript parses; transactional live SQL checks passed profile isolation and correct course/section matches, with rollback. Browser smoke and actual email-delivery/redirect verification still pending; do not claim deployment until verified.

## 2026-11-22 — ChatGPT: Private exam room database

- Imported 310 room rules covering 110 courses and all 16 pages of the uploaded CBS final exam notice (2569, semester 1) directly into Supabase. Raw student-ID ranges remain private and are not committed to this public repository.
- Added per-authenticated-user `gs_exam_profiles` with RLS and `gs_exam_rooms_for_me` for matching student ID, course code and section. The original email-only grade tracker is unchanged; verified auth is required before the web UI can use these APIs.
- Verified import counts, ID/section match examples and role permissions. One malformed student-ID interval on page 3 (2601354) was omitted pending confirmation. No browser smoke test (no frontend changes).

# Changelog

Newest first. Each entry: date · who (which AI / person) · what changed · files.
Add yours at the top before you finish.

## 2026-11-22 · ChatGPT · Pause exam-room and experimental login features
- `public/index.html`: restore original email-only sign-in and guest mode and the original course exam-date flow. Remove individual exam-room page, student-ID/PDF handling, embedded room rules, private central-exam/admin UI, OAuth and OTP preview paths. Keep existing exam dates and calendar, and all unrelated card layout, course priority, type chips, color, timetable, GPA and grading improvements. No stored grade fields are deleted or renamed.
- `supabase/migrations/20261122_pause_school_login_exam_rooms.sql`, `supabase/schema.sql`: revoke anon/authenticated execution of all eight experimental exam and school RPCs; retain private tables and historical migration files. Original grade RPC permissions unchanged, all 12 existing grade accounts preserved. OAuth provider settings are not managed by this migration. No personal room data imported or published. Legacy email-only access is still not verified authentication.
- Validation: three inline scripts parsed; original sign-in and exam-date helpers exactly match the pre-feature source, course ordering and layout changes retained, experimental UI references absent. SQL verification: all eight experimental RPCs inaccessible to anon/authenticated; original load/save available. Full Playwright/browser regression remains pending.

## 2026-11-22 · ChatGPT · Resolve PR #5 conflict and stage school sign-in safely
- Preserve the final course ordering and course type labels from merged PR #4. Keep existing production entry and existing grade RPCs until verified sign-in is tested. New school authentication is available on the named preview host or in an explicitly opted-in tab (`?school_preview=1`); `?school_preview=0` returns to the existing entry. OAuth callback and session restoration retain the selected preview mode. Verified mode never accepts the legacy email-only login, uses the new authenticated RPCs, and keeps its local state separate from legacy accounts.
- All three inline JS scripts parsed. Six staged routing cases and exact equality of the course ordering helper with main passed. Full browser and real Google provider sign-in tests remain pending. Merging this staged code does not activate the university-only requirement site-wide or fix the pre-existing legacy grade RPC access risk. Cutover still requires successful real sign-in, data migration planning, and revocation of legacy RPC permissions.

## 2026-11-22 · ChatGPT · University email login from entry (staged)
- `public/index.html`: replace email-only login and secondary exam OTP with one Google Workspace OAuth session, PKCE callback and server admission check. Student account requires a verified 10-digit `@student.chula.ac.th` address with a trusted Chula hosted-domain claim; single designated administrator exception. Student ID is bound by the server from the verified email. No typed-email login or automatic guest-state import. New grade RPCs derive email from authenticated identity; per-user local cache key uses Auth ID. Exam lookup shares the authenticated session.
- Applied `supabase/migrations/20261122_school_google_login.sql` to live GradeSpace: private singleton owner email configured separately, automatic admin activation only after verified OAuth, student binding, and own-account load/save. All 12 existing grade rows preserved. No raw identifiers or owner email committed. Anonymous execution denied and authenticated role without verified identity rejected for all new RPCs. Three inline JS scripts syntax checked; real OAuth, browser tests and positive account tests pending.
- Old `gs_load`/`gs_save` remain available for production compatibility until coordinated cutover; they are a known security risk and MUST have public/anon/authenticated execute revoked when the verified UI is deployed and tested. Do not describe production as secure yet. Existing personal-email accounts need a verified transfer plan; do not copy by typed email. PDF import and publication still pending. PR #5 remains draft.

## 2026-11-22 · ChatGPT · Google sign-in alternative for private exam verification
- `public/index.html`: add Google OAuth with PKCE, explicit callback exchange, verified Google email match to the current GradeSpace account, and memory-only access/refresh tokens. Only temporary PKCE verifier and expected account persist in sessionStorage during redirect. Email OTP remains optional.
- Gmail SMTP repeatedly returned 535 and 504; Google provider setup is pending in Google Cloud and Supabase. Add the exact app origin and the callback redirect URL (`/?exam_oauth=1`) to their respective allowlists. Supabase callback: `https://jecdbhfnuudmngpqmrrq.supabase.co/auth/v1/callback`. Never commit OAuth secrets.
- Three inline JS scripts syntax parsed. Real OAuth, browser and admin authorization tests pending. No existing grade login, data, or database policy changes. PR #5 stays draft.

## 2026-11-22 · ChatGPT · Private exam migration applied
- Applied private exam migration to GradeSpace Supabase; verified RLS on all three private tables, no direct anon/authenticated SELECT, and no anonymous EXECUTE on five new RPCs. Authenticated RPCs have explicit identity/role checks; full end-to-end tests pending.
- Updated schema reference. Admin Auth user does not yet exist; OTP setup/verification, singleton bootstrap, notice import and role-based integration tests remain pending. No changes to legacy grade RPCs or saved grades. Existing anonymous grade RPCs remain a separate security issue.

## 2026-11-22 · ChatGPT · Private central exam database (deployment pending)
- Added `supabase/migrations/20261122_private_exam_notices.sql`: private schema, exactly one administrator slot tied to a confirmed Supabase Auth user ID and verified email, unique admin-approved student identity bindings, versioned notice publishing, and own-ID-only lookup RPCs. Anonymous callers and authenticated users cannot read the private tables. All admin RPCs independently check administrator identity.
- `public/index.html`: OTP verification isolated from legacy grades login; conditional admin page, PDF extraction and row/range review, publication history, identity approval/revocation, central results shared via the exam lookup helper. Verified session and central lookup results stay in memory; no other student's ID rules are returned to students.
- Not applied to Supabase: connector authorization, Auth email-OTP configuration, singleton admin bootstrap, actual notice import/review and SQL access-control tests remain pending. The supplied PDF is not committed to GitHub. Full central coverage and automatic official notice discovery are not enabled yet. Existing grades login is still legacy email-only.
- Validation: all inline JS parsed; synthetic admin parser tests confirmed multi-range extraction and no full ranges retained in personal import. Browser/PDF and SQL integration tests still required.

## 2026-11-22 · ChatGPT · Revised course priority and type labels
- `public/index.html`: per-semester automatic priority is relative grading (all score states), required criterion courses with actual scores/recorded grades, criterion courses without actual scores, non-GenEd S/U, GenEd, then other courses (including scored criterion electives and unknown grading methods). GenEd and S/U take category precedence. Stable within groups. Actual zero counts; predictions do not. Manual override and reset retained.
- Show compact Required / Elective / GenEd badges on all course cards and details in Thai and English. Updated GenEd ordering hint.
- Validation: all three inline scripts parsed; isolated tests passed for all six priorities, score transition, zero and predicted scores, manual override and reset. Browser layout testing pending.

## 2026-11-22 · ChatGPT · Automatic exam rounds and aligned cards
- `public/index.html`: save a visible, editable 10-digit student ID locally; optional hide/show; default exam session to automatic using Bangkok date and the official Chula semester calendar for 2569, with manual override. For other terms use recorded exam dates or ask the user to select the session.
- Include section-wide room assignments from the supplied CBS final notice, without publishing student ID ranges or individual identifiers. Where rooms depend on a student-number range, local PDF import remains available. Central official PDF source is not configured: no verified accessible source URL was found; no complete automatic individual lookup is claimed. A verified source or an authenticated private backend is needed for that feature.
- Dashboard upcoming and calendar use the same resolved exam record as course cards; dates from known exam schedules supersede stale assessment dates. Show time and venue or explicit unknown status, and prevent duplicate exam entries. Course cards stretch to the tallest card in their own row with aligned bottom actions.
- Validation: three inline JS scripts syntax-checked; isolated round-switching and dashboard exam de-duplication/date/venue checks passed. Browser/Playwright tests pending; verify the supplied PDF import and responsive layout before merging.

## 2026-11-22 · ChatGPT · Course UI, unique course colors, timetable and personal exam rooms
- `public/index.html`: compact withdrawn/completed course cards; inset dropdown chevrons; shorter grade labels; visible pencil edit action; viewport-clamped, portal-based tooltips; aligned course header; GPA contributing course/credit coverage.
- Unique colors across saved course enrollments (including previous years/terms), with a custom hex color picker and duplicate validation. Existing duplicate colors are reassigned on normalization; no scores or grade records are altered.
- Timetable: normalize numeric Sec labels; distinguish missing section from missing matching data; preserve simultaneous distinct class components/rooms; show Sec and course color. Owner's actual personal timetable remains unverified pending comparison with Reg Chula's personal schedule.
- Exam dates remain sourced from existing Reg/shared sources; shared room values are not assumed to be personal assignments. Personal room editor stores explicitly entered rooms within the existing `exams` field, scoped to course/term/Sec/date; unknown rooms are labeled unconfirmed. Do not use real student data on a preview because the frontend still points to live Supabase.
- Suppress impossible predicted totals above 100% (except explicit bonus items) and surface invalid weight/max-score warnings without changing saved scores.
- Validation: all 3 inline JS scripts syntax-parsed; isolated JS checks passed for 100 unique course colors, normal/invalid predicted totals, timetable missing Sec/data and simultaneous class components, and personal room isolation. Playwright not run: execution environment cannot resolve GitHub/npm network; preview and browser smoke test still required before merge.

## 2026-11-22 · Owner · Cloudflare Auto Deploy test
- Test GitHub integration without changing website functionality.

## 2026-11-22 · Claude (claude.ai) · Repository set up for multi-AI work
- Moved the project into this repository: `public/index.html`, edge functions, `supabase/schema.sql`
  (exported from the live database), smoke test, `AGENTS.md` handoff rules.

## 2026-11-22 · Claude (claude.ai) · Grading editor, grade-only finals, calendar colours
- "แก้" next to the grading badge opens a grading editor: letter grades (criterion / norm / not sure)
  with editable cut-offs, or S/U with the pass mark. The student's choice beats shared syllabus data
  (`gradingUser`).
- After the final exam date: prompt to record the official grade without a final score; missing scores
  show "ไม่ประกาศคะแนน"; the implied score range is shown from the grade.
- Exam calendar: course colours, today highlighted, "Today" button, all upcoming exams (not just 6).
- Adding next term's courses no longer switches the dashboard away from a term that is still running.
- Full names from Reg replace short plan names ("Intmd Acctg" → "Intermediate Accounting").
- Business Foundation: 3 credits (S/U) in the catalog.

## 2026-11-22 · Claude · Study plans, majors, GenEd picker, S/U fix
- Study plan: programme + major per year (switching majors supported); "add next term with its required
  courses" on the dashboard and the Years page; 4-year overview.
- GenEd picker: list from gened.chula.ac.th (`gened-sync`, daily) + open/closed, sections, times and finals
  from Reg; filters by group, open this term, no clash with own classes.
- S/U courses always count as pass-mark grading (never norm-referenced).

## 2026-11-21 · Claude · Cleaner layout, consistent names
- Compact course cards, dashboard header, course page (phone and desktop); reference panels folded.
- ALL-CAPS course names shown in Title Case; Sec shown beside the code instead of in the name.

## 2026-11-20 · Claude · Scanner accuracy, MCV paste, calendar export, timetable
- Screenshot scan: full resolution, tall images cut into overlapping parts, known assessments sent as hints,
  automatic second look at suspicious numbers, editable review table; falls back to other models when busy.
- "Paste from MCV" (score table from MyCourseVille Portfolio).
- Type 39/55 in score boxes; needed final score in raw points; .ics calendar export; weekly timetable with
  class/exam clash warnings (from Reg).
- Reg Chula sync (`reg-sync`), daily backups and field-keeping merge in `gs_save`.

## Earlier (Nov 2026) · Claude and another AI
- Core app: courses, weighted assessments, like-for-like estimates, GPA, simulator, GenEd credits,
  drag-to-reorder, course search, plan picker, shared Google Sheets catalog, dark mode, TH/EN.
