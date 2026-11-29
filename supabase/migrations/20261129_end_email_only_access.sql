-- End email-only access to grades (2026-11-29, Claude). Secure sign-in, final step.
-- STATUS: written, NOT applied. Apply ONLY after all of these are live:
--   1. custom SMTP + {{ .Token }} email template (docs/secure-signin.md steps 1–2),
--   2. 20261126_verified_email_signin.sql,
--   3. the website with GS_WEB.otp = true (every student signs in with an emailed code).
-- Applying it earlier locks every student out of their saved grades until otp is switched on.
--
-- Before this file, anyone holding the public (publishable) key could call gs_load / gs_save with any
-- student's email and read or overwrite their grades. After it, only gs_me_load / gs_me_save work, and
-- they take the email from the verified Supabase Auth session. No data is moved, renamed or deleted.
begin;

revoke execute on function public.gs_load(text) from public, anon, authenticated;
revoke execute on function public.gs_save(text, jsonb, bigint) from public, anon, authenticated;

-- The device-secret exam-room RPC was also callable without sign-in; verified students go through
-- gs_exam_rooms_for_me instead.
revoke execute on function public.gs_exam_device(text,text,text,text,text,text,text,jsonb) from public, anon;

commit;

-- Rollback (re-opens email-only access — only for an emergency, e.g. code emails stop arriving):
-- begin;
-- grant execute on function public.gs_load(text), public.gs_save(text, jsonb, bigint) to anon, authenticated;
-- grant execute on function public.gs_exam_device(text,text,text,text,text,text,text,jsonb) to anon;
-- commit;
