-- Start from nothing, then give the Data API roles only what the site uses.
revoke all on public.progress, public.rounds, public.practice_days from anon, authenticated;

grant select, insert, update, delete on public.progress to authenticated;
grant select, insert, update on public.rounds to authenticated;
grant select on public.practice_days to authenticated;
-- The keep-awake ping reads one row without signing in; row-level security gives it an empty answer.
grant select on public.rounds to anon;
