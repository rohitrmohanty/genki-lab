-- The Road to Japan: progress sync.
-- For a brand-new project: paste this whole file into Supabase > SQL Editor and press Run. It is safe to run again.
-- The genki-lab project was set up from the files in supabase/migrations/, which Supabase's GitHub
-- integration applies on push to main. Put future database changes there as new, later-dated files.

-- One row per person: the whole tracker state (station marks, trip date, kana trainer scores).
create table if not exists public.progress (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- One row per finished kana trainer round, so you can see progress over time.
create table if not exists public.rounds (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id  text not null unique,          -- set by the page, so a retried upload is not saved twice
  played_at  timestamptz not null default now(),
  what       text not null check (what in ('chars', 'words')),
  mode       text not null check (mode in ('tap', 'type', 'rev')),
  script     text not null check (script in ('h', 'k', 'b')),
  asked      int  not null check (asked >= 0),
  correct    int  not null check (correct >= 0 and correct <= asked),
  seconds    int  not null check (seconds >= 0),
  avg_ms     int  not null check (avg_ms >= 0),
  missed     text[] not null default '{}',
  slow       text[] not null default '{}'
);
create index if not exists rounds_user_played on public.rounds (user_id, played_at desc);

-- Only you can see or change your own rows.
alter table public.progress enable row level security;
alter table public.rounds   enable row level security;

drop policy if exists "Own progress" on public.progress;
create policy "Own progress" on public.progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Own rounds" on public.rounds;
create policy "Own rounds" on public.rounds
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Let signed-in users reach the tables through the Data API (row-level security above still limits them
-- to their own rows). Needed when "Grant API access to new tables automatically" is off.
grant usage on schema public to anon, authenticated;
-- Start from nothing, in case "Grant API access to new tables automatically" was left on.
revoke all on public.progress, public.rounds from anon, authenticated;
grant select, insert, update, delete on public.progress to authenticated;
grant select, insert, update on public.rounds to authenticated;
-- The keep-awake GitHub Action asks for one row without signing in. Row-level security has no rule for
-- signed-out visitors, so it always gets an empty answer; it only keeps the project active.
grant select on public.rounds to anon;

-- Practice per day: rounds, answers and accuracy. Runs with your permissions, so it only shows your rows.
create or replace view public.practice_days
with (security_invoker = true) as
select
  user_id,
  (played_at at time zone 'Europe/Dublin')::date as day,
  count(*)                                        as rounds,
  sum(asked)                                      as answers,
  sum(correct)                                    as correct,
  round(100.0 * sum(correct) / nullif(sum(asked), 0), 1) as accuracy,
  round(avg(avg_ms))                              as avg_ms
from public.rounds
group by user_id, day;
revoke all on public.practice_days from anon, authenticated;
grant select on public.practice_days to authenticated;

-- If "Enable RLS on new tables automatically" is on, Supabase adds this function. The website's roles never
-- create tables, so they don't need to run it.
do $$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;


-- ---------- answers and mix-ups (migration 20261213103004) ----------
-- One row per answer in the kana trainer: what was asked, what you picked or typed, and how long it took.
create table if not exists public.answers (
  id              bigint generated always as identity primary key,
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id       text not null unique,          -- set by the page, so a retried upload is not saved twice
  round_client_id text,                          -- the round this answer belongs to (rounds.client_id)
  answered_at     timestamptz not null default now(),
  item            text not null,                 -- what was asked: h:ね, k:シ or w:きっぷ
  mode            text not null check (mode in ('tap', 'type', 'rev')),
  correct         boolean not null,
  picked          text,                          -- the option chosen or the text typed
  picked_item     text,                          -- the character that answer belongs to, when there is one
  ms              int not null check (ms >= 0)
);
create index if not exists answers_user_time on public.answers (user_id, answered_at desc);

alter table public.answers enable row level security;
drop policy if exists "Own answers" on public.answers;
create policy "Own answers" on public.answers
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.answers from anon, authenticated;
grant select, insert, update on public.answers to authenticated;

-- Your mix-ups over the last 60 days: what you were asked, what you answered instead, how often.
create or replace view public.confusion_pairs
with (security_invoker = true) as
select user_id, item, picked_item, count(*) as times, max(answered_at) as last_at
from public.answers
where not correct and picked_item is not null and picked_item <> item
  and answered_at > now() - interval '60 days'
group by user_id, item, picked_item;

-- Each kana over the last 30 days: answers, accuracy and median time for right answers.
create or replace view public.kana_stats
with (security_invoker = true) as
select user_id, item,
  count(*)                                                       as answers,
  round(100.0 * avg(correct::int), 1)                            as accuracy,
  percentile_cont(0.5) within group (order by ms) filter (where correct) as median_ms,
  max(answered_at)                                               as last_at
from public.answers
where answered_at > now() - interval '30 days'
group by user_id, item;

revoke all on public.confusion_pairs, public.kana_stats from anon, authenticated;
grant select on public.confusion_pairs, public.kana_stats to authenticated;
