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

-- The exam-room RPC trusted the email in the request. Same signature (the website keeps calling it), but the
-- email now comes from the verified session, so a signed-in student can only reach their own saved student ID.
create or replace function public.gs_exam_device(p_email text, p_device text, p_action text, p_student_id text default null,
  p_year text default null, p_term text default null, p_round text default null, p_courses jsonb default null)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare e text := public.gs_me_email();
begin
  if e is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return gs_room_data.device_exam(e, p_device, p_action, p_student_id, p_year, p_term, p_round, p_courses);
end;
$function$;
revoke execute on function public.gs_exam_device(text,text,text,text,text,text,text,jsonb) from public, anon;
grant execute on function public.gs_exam_device(text,text,text,text,text,text,text,jsonb) to authenticated;
revoke execute on function gs_room_data.device_exam(text,text,text,text,text,text,text,jsonb) from public, anon, authenticated;

commit;

-- Rollback (re-opens email-only access — only for an emergency, e.g. code emails stop arriving):
-- begin;
-- grant execute on function public.gs_load(text), public.gs_save(text, jsonb, bigint) to anon, authenticated;
-- create or replace function public.gs_exam_device(p_email text, p_device text, p_action text, p_student_id text default null,
--   p_year text default null, p_term text default null, p_round text default null, p_courses jsonb default null)
--   returns jsonb language sql security invoker set search_path to '' as $$select gs_room_data.device_exam(p_email,p_device,p_action,p_student_id,p_year,p_term,p_round,p_courses)$$;
-- grant execute on function gs_room_data.device_exam(text,text,text,text,text,text,text,jsonb) to anon, authenticated;
-- grant execute on function public.gs_exam_device(text,text,text,text,text,text,text,jsonb) to anon, authenticated;
-- commit;
