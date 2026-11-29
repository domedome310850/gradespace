-- Extra stand-ins for 20261129_scan_quota.sql / 20261129_end_email_only_access.sql (run after verified-signin.setup.sql).
create role service_role nologin;
create function public.gs_exam_device(text,text,text,text,text,text,text,jsonb) returns jsonb
  language sql security definer set search_path to '' as $$ select '{"ok":true}'::jsonb $$;
grant execute on function public.gs_exam_device(text,text,text,text,text,text,text,jsonb) to anon, authenticated;
