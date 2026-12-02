# GradeSpace exam schedule audit — 2 December 2026 (Bangkok)

Baseline [main f297fc8](https://github.com/domedome310850/gradespace/tree/f297fc8c9239a2c37d5a1c0df3c4ebf4e262202e). Production database and Worker checks were read-only. The live spreadsheet update added three reference rows. Production rollout requires owner approval.

## Evidence from connected systems

| System | Observation |
| --- | --- |
| [Supabase GradeSpace](https://supabase.com/dashboard/project/jecdbhfnuudmngpqmrrq) | CU program S had 96 offerings in 2569/1 (65 with midterms, 74 with finals) and 212 in 2569/2 (77 with midterms, 113 with finals). The queue had 96/212 successful and 54/250 not-offered entries, respectively. Edge Function reg-sync v8 was active. In the initial snapshot, the 10-minute Cron last ran successfully at 21:40 Bangkok and pg_net showed twelve HTTP 200 responses in the preceding two hours. The newest offering at that snapshot was fetched at 13:40 Bangkok. The queue already schedules a successful offering for its next upstream check 24 hours later. |
| [Cloudflare Worker](https://gradespace-th.dome-dome310850.workers.dev/) | Version 26b344c4-f34e-48c5-a7b7-cdaf9431275b had 100% traffic, deployed 29 Nov at 16:27 Bangkok. Production index.html matched GitHub main byte-for-byte (SHA-256 9440d1594cee90dcbba3a7eb080c40a224164e4847d4465b45b0b571051671b1) and the service worker returned v24. Worker had no scheduled triggers. |
| [Shared Course Master](https://docs.google.com/spreadsheets/d/1lrImUiBjeILMYgpzS7SFg_MQmjzE2ciyNHVhCO8Shw8/edit#gid=987010102&range=A182:S184) | Course Offerings A2:S181 originally had 95 rows (87 codes) for 2569/1 and 85 rows (85 codes) for 2569/2. Supabase matched 87 and 84 codes. The 103 and 104 dates available in both sources matched by day, respectively. Two term-1 times differed and five further term-1 exam entries contained dates only in Sheets. Added and read back three source-linked Reference rows in A182:S184. The legacy app imports only Verified rows. |
| [User Registrations](https://docs.google.com/spreadsheets/d/1dV0yYyLsHlsLntSooUfcejJ7kNLbT0TggVusbsMYDz4/edit#gid=165893004) | Courses AA1:AI1 defines exam-date, time and university fields. The existing account-load/save flow writes a private snapshot. The branch reuses the same public/manual date resolver and includes active institution. Historical rows may remain stale until the snapshot runs after deployment. The live audit read headers, with no student rows copied or rewritten. |
| [Room references](https://docs.google.com/spreadsheets/d/1lrImUiBjeILMYgpzS7SFg_MQmjzE2ciyNHVhCO8Shw8/edit#gid=987010115) | The reference tab has six rows for term 1. Supabase has 310 private room rules for 2569/s1/final. Some reference rows omit section scope and one flags a conflicting venue. The public Reg section records contain teaching locations. |
| [TU Registrar](https://reg.tu.ac.th/content/93) | The 2569 midterm/final calendar documents and the separate public offering search are available. The [offering app](https://vnweb68.reg.tu.ac.th/registrar/classinfo) contains a paginated class-info workflow with year, term and campus filters. A direct anonymous sample lookup returned HTTP 404 in the audit environment. The workflow needs confirmation of access and a stable source of course/section exam data before server-side integration. TU continues to use its own workspace and user dates. |

## CU Get Reg cross-check

Eight public course pages explicitly returned year 2569, term 2 and program S. Both exam rounds and all published times matched Supabase. Source dates with Buddhist Era year 2570 are shown below in Gregorian ISO format and Bangkok local time.

| Course | Midterm | Final |
| --- | --- | --- |
| [0299003](https://cugetreg.com/S/courses/0299003?term=2569%2F2) | TBA | 2027-04-29 13:00–16:00 |
| [0299004](https://cugetreg.com/S/courses/0299004?term=2569%2F2) | TBA | 2027-04-27 13:00–16:00 |
| [2301115](https://cugetreg.com/S/courses/2301115?term=2569%2F2) | 2027-02-23 13:00–16:00 | 2027-04-29 08:30–11:30 |
| [2301101](https://cugetreg.com/S/courses/2301101?term=2569%2F2) | 2027-02-23 13:00–16:00 | 2027-04-28 08:30–11:30 |
| [2601113](https://cugetreg.com/S/courses/2601113?term=2569%2F2) | 2027-02-26 08:30–11:30 | 2027-04-27 13:00–16:00 |
| [2601115](https://cugetreg.com/S/courses/2601115?term=2569%2F2) | 2027-03-01 13:00–15:00 | 2027-05-06 08:30–11:30 |
| [2900111](https://cugetreg.com/S/courses/2900111?term=2569%2F2) | 2027-02-23 08:30–10:30 | 2027-05-06 08:30–11:30 |
| [5500111](https://cugetreg.com/S/courses/5500111?term=2569%2F2) | 2027-03-01 08:30–10:30 | 2027-04-26 08:30–10:30 |

In unsectioned term-1 Sheet rows, 2601422 midterm ends at 15:00 versus 16:00 in Reg and 2603373 final uses 08:30–11:30 versus 13:00–16:00 in Reg. Sheet-only term-1 dates are 2601213 midterm, 2603469 final, 2603483 midterm and final, and 3200106 Sec 73 final. These comparisons use course-level Reg data. Keep the original sheet evidence pending section-level confirmation.

## Application behavior

- The resolver applies explicit student changes per round, followed by an authorized unique personal notice, then CU public Reg data in Supabase. An exact-section verified Sheet record is the fallback when there is no official offering. An assessment due date saved by the user can supply a date when the exam has no resolved date.
- Academic year, term including summer, course, program S and campus scope the lookup. An explicit section must exist in Reg. Where section data supplies its own exam field, an explicit null represents an unpublished date. Without a selected section, all listed sections must agree. CU payloads currently expose course-level exam slots, so section-override support is exercised with fixtures.
- The visible app reads public offerings every 10 minutes. A failed read keeps the previous row and retries after one minute. Visibility and network recovery can trigger a read when due. Refreshes do not save registrar dates into the student's record or initiate a private snapshot.
- Dashboard, Course Cards, Course Details, Calendar export and Study Priority use the same resolved dates. Dashboard warnings detect overlapping times for different courses. Consecutive sessions and unknown times do not count as overlaps.
- Private room rules and profiles have RLS. Anon and authenticated roles lack direct read access to the rules and execute access to the sync-token checker. The public request RPC and legacy email-only grade RPCs remain an existing security concern. No app authentication or database schema changes are part of the branch.

## Verification in this branch

- The Playwright exam matrix uses synthetic accounts and intercepted network calls. It covers 390 px and 1280 px, light and dark, Thai and English, case by case. It checks section selection and conflicting sections, manual dates, stale Sheet values, TBA, overlaps, a failed read, a rescheduled exam, Bangkok-to-UTC ICS export and the intercepted private snapshot payload.
- The regular npm test suite also covers wider desktop, TU routes, university isolation, grade and study calculations, OTP and exam-device flows. A standalone parser check used synthetic Reg HTML for a published slot, TBA and a missing label, as well as invalid dates and times.
- Browser fixtures use no live student IDs, records or writes. The live comparisons use aggregate counts and public offering fields.

## Outstanding validation

- Run the updated reg-sync in an isolated environment with a verified upstream response. The direct Reg request from the audit environment returned HTTP 503. Check response handling with live HTML before rollout. Keep the existing per-course upstream cadence.
- Obtain official term-2 room records and confirm their section and student-range scope before importing. For TU, verify an authorized source, program/campus/section keys and stable exam status before enabling a separate TU sync.
- Verify an isolated Apps Script snapshot write against synthetic student fixtures. The production-connected spreadsheet was inspected at the header level.
