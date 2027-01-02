-- Scan quota for the gs-scan edge function (2026-11-29, Claude).
-- STATUS: apply BEFORE deploying the new gs-scan (the function refuses to scan when this RPC is missing).
--
-- Why: gs-scan runs with JWT verification off and used to accept any request, so anyone who found the URL
-- could spend the owner's Gemini/Anthropic key. The function now asks gs_scan_take() for one unit of quota
-- per scan. Subjects are 'u:<auth user id>' for verified students and 'ip:<sha-256 of IP>' otherwise
-- (raw IPs are never stored). One extra row, subject '*', caps all scans per day.
-- Service role only: anon and signed-in users cannot call or read any of this.
begin;

create table if not exists public.gs_scan_usage (
  subject text not null check (length(subject) between 1 and 80),
  day date not null,
  n integer not null default 0,
  primary key (subject, day)
);
alter table public.gs_scan_usage enable row level security;
revoke all on table public.gs_scan_usage from public, anon, authenticated;

-- Takes one scan for p_subject if both it and the daily total are under their limits. Returns true when allowed.
create or replace function public.gs_scan_take(p_subject text, p_limit integer, p_total integer)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare
  d date := (now() at time zone 'Asia/Bangkok')::date;
  used integer;
  total integer;
begin
  if p_subject is null or p_subject = '*' or length(p_subject) > 80 then raise exception 'invalid subject'; end if;
  -- lock the day's total row so concurrent scans can't both slip past the cap
  insert into public.gs_scan_usage (subject, day, n) values ('*', d, 0) on conflict do nothing;
  select n into total from public.gs_scan_usage where subject = '*' and day = d for update;
  select n into used from public.gs_scan_usage where subject = p_subject and day = d;
  if total >= p_total or coalesce(used, 0) >= p_limit then return false; end if;
  insert into public.gs_scan_usage (subject, day, n) values (p_subject, d, 1)
  on conflict (subject, day) do update set n = public.gs_scan_usage.n + 1;
  update public.gs_scan_usage set n = n + 1 where subject = '*' and day = d;
  return true;
end;
$function$;
revoke all on function public.gs_scan_take(text, integer, integer) from public, anon, authenticated;
grant execute on function public.gs_scan_take(text, integer, integer) to service_role;

commit;

-- Housekeeping (add to the existing backup-cleanup cron, or run by hand):
--   delete from public.gs_scan_usage where day < (now() at time zone 'Asia/Bangkok')::date - 30;
-- Rollback:
--   drop function if exists public.gs_scan_take(text, integer, integer); drop table if exists public.gs_scan_usage;
