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
