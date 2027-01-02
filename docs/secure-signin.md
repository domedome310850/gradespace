# Secure sign-in — step 1: one-time email code (2026-11-26, go-live branch 2027-01-02)

Owner approved the plan: (1) verified email sign-in → (2) OAuth for outside AI → (3) ChatGPT/Claude connector.
This file covers step 1. **Nothing here is live until the owner does the checklist below.**

## How it works
- Students sign in with their email and a one-time code from Supabase Auth (`signInWithOtp` → `verifyOtp`).
- Data does **not move**. It stays in `gradespace_by_email`, keyed by email. Verified students use
  `gs_me_load` / `gs_me_save`, which read the email from the signed-in session (`auth.users`, confirmed only).
- The first verified load marks the row `verified_at`. From then on `gs_load` / `gs_save` (email-only) refuse
  that row, so typing someone's email no longer opens their grades.
- Rows that never signed in with a code keep working email-only (old cached pages keep working too) until the owner
  decides to switch email-only off for everyone.
- Guest mode (data in the browser only) is unchanged.
- `GS_WEB.otp` in `public/index.html` switches it; the go-live branch ships `true`.
- If a session ends elsewhere, the account closes but this device's copy stays for the next sign-in.

## Go-live checklist (in this order)
Steps 1–2 are the owner's (they need a password and dashboard settings). Steps 3–6 can be done by an AI once the owner says go.

1. **Email sending** — Supabase's built-in sender only reaches the project team and allows 2 emails an hour.
   Authentication → Emails → SMTP Settings → enable custom SMTP. Simplest without a domain: a Gmail account
   with 2-Step Verification and an app password (myaccount.google.com/apppasswords):
   host `smtp.gmail.com`, port `465`, username and sender = the full Gmail address, password = the app password,
   sender name `GradeSpace`. Students see this address, so a separate Gmail account is better than a personal one.
   Personal Gmail sends about 500 a day; Supabase starts at 30 an hour (Authentication → Rate Limits).
   Never paste the app password into a chat, the repo or an issue.
2. **Two email templates** — Authentication → Emails → Templates: put the code in **both** *Confirm sign up* and
   *Magic link or OTP*. Supabase uses *Confirm sign up* the first time an address signs in, so with only the second
   one changed every existing student would get a link instead of a code.
   Subject: `{{ .Token }} คือรหัสเข้าสู่ GradeSpace`
   Body: `<p>รหัสเข้าสู่ GradeSpace ของคุณ / Your GradeSpace code</p><h2>{{ .Token }}</h2><p>ถ้าคุณไม่ได้ขอรหัสนี้ ไม่ต้องทำอะไร / If you didn't ask for this, ignore it.</p>`
3. **Database, additive part:** apply `20261126_verified_email_signin.sql`. The live site keeps working as before.
4. **Website:** merge the PR with `otp: true` (deploys `public/`). Test with one real account: code arrives, old
   courses are there, a second browser also needs a code.
5. **End email-only access, right after step 4 works:** apply `20261129_end_email_only_access.sql`. Until then, a row
   that never signed in with a code can still be opened by its email. Then set the `gs-scan` secret
   `SCAN_REQUIRE_AUTH=true` and copy the live functions into `supabase/schema.sql`.
6. **Mistyped accounts:** a few rows were saved under a misspelled domain and can never receive a code. Don't move
   them automatically: the owner confirms who each belongs to, then the data is copied to the right address.

Rollback: `otp: false` plus the rollback blocks at the bottom of the two migrations.

## Scan quota (independent of the steps above — do it now)
`gs-scan` used to accept any request, so anyone could spend the AI key. Order matters:
1. apply `supabase/migrations/20261129_scan_quota.sql`;
2. deploy: `supabase functions deploy gs-scan --project-ref jecdbhfnuudmngpqmrrq --no-verify-jwt`.
Limits per Bangkok day, changeable as Edge Function secrets: `SCAN_DAILY_USER` (verified student, default 20),
`SCAN_DAILY_IP` (not signed in, per hashed IP, default 15), `SCAN_DAILY_TOTAL` (everyone, default 300).
