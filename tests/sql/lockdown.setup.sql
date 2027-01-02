-- Extra stand-ins for 20261129_scan_quota.sql / 20261129_end_email_only_access.sql (run after verified-signin.setup.sql).
create role service_role nologin;
create schema gs_room_data; grant usage on schema gs_room_data to anon, authenticated;
-- same signature as live; echoes the email it was given so the test can see whose profile is reached
create function gs_room_data.device_exam(p_email text, p_device text, p_action text, p_student_id text default null, p_year text default null, p_term text default null, p_round text default null, p_courses jsonb default null) returns jsonb
  language sql security definer set search_path to '' as $$ select jsonb_build_object('email', p_email) $$;
grant execute on function gs_room_data.device_exam(text,text,text,text,text,text,text,jsonb) to anon, authenticated;
create function public.gs_exam_device(p_email text, p_device text, p_action text, p_student_id text default null, p_year text default null, p_term text default null, p_round text default null, p_courses jsonb default null) returns jsonb
  language sql set search_path to '' as $$ select gs_room_data.device_exam(p_email,p_device,p_action,p_student_id,p_year,p_term,p_round,p_courses) $$;
grant execute on function public.gs_exam_device(text,text,text,text,text,text,text,jsonb) to anon, authenticated;
