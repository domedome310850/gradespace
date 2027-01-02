\set ON_ERROR_STOP 0
-- scan quota: only service_role may take scans
set role anon;
select 's1 anon cannot take a scan (expect permission denied)'; select public.gs_scan_take('ip:x', 5, 5);
select 's2 anon cannot read usage (expect permission denied)'; select count(*) from public.gs_scan_usage;
reset role;
set role authenticated;
select 's3 authenticated cannot take a scan (expect permission denied)'; select public.gs_scan_take('u:x', 5, 5);
reset role;
set role service_role;
select 's4 per-subject limit 2', public.gs_scan_take('u:a', 2, 10), public.gs_scan_take('u:a', 2, 10), public.gs_scan_take('u:a', 2, 10);
select 's5 daily total 3 caps other subjects', public.gs_scan_take('u:b', 5, 3), public.gs_scan_take('u:c', 5, 3);
select 's6 reserved subject (expect invalid subject)'; select public.gs_scan_take('*', 5, 5);
reset role;
select 's7 usage', string_agg(subject || '=' || n, ',' order by subject) from public.gs_scan_usage;
-- email-only access is gone; verified access still works
set role anon;
select 'e1 anon gs_load (expect permission denied)'; select * from public.gs_load('b@x.com');
select 'e2 anon gs_save (expect permission denied)'; select public.gs_save('b@x.com','{"v":9}',9);
select 'e3 anon gs_exam_device (expect permission denied)'; select public.gs_exam_device('a','b','c',null,null,null,null,null);
reset role;
set role authenticated;
select 'e4 authenticated gs_load (expect permission denied)'; select * from public.gs_load('b@x.com');
set test.uid = '11111111-1111-1111-1111-111111111111';
select 'e5 verified me load still works', (select count(*) from public.gs_me_load());
select 'e6 exam device uses the session email, not the request', public.gs_exam_device('victim@x.com','b','get')->>'email';
select 'e6b inner function not callable directly (expect permission denied)'; select gs_room_data.device_exam('victim@x.com','b','get');
set test.uid = '';
select 'e6c no session (expect not signed in)'; select public.gs_exam_device('a@x.com','b','get');
reset role;
select 'e7 data untouched', count(*) from public.gradespace_by_email;
