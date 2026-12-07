-- Paste this whole file into Supabase › SQL Editor › New query, then press Run. Run it once.
-- One row per student per question: their latest answer. Each student can only see and change their own rows.

create table if not exists public.answers (
  user_id     uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  course      text        not null check (char_length(course) between 1 and 40),
  question_id integer     not null check (question_id > 0),
  choice      text        not null check (char_length(choice) <= 10),
  correct     boolean     not null,
  attempts    integer     not null default 1 check (attempts between 1 and 10000),
  updated_at  timestamptz not null default now(),
  primary key (user_id, course, question_id)
);

alter table public.answers enable row level security;

-- Let signed-in students reach the table through the API (RLS still limits each one to their own rows)
revoke all on public.answers from anon;
grant select, insert, update, delete on public.answers to authenticated;

drop policy if exists "read own answers"   on public.answers;
drop policy if exists "add own answers"    on public.answers;
drop policy if exists "change own answers" on public.answers;
drop policy if exists "delete own answers" on public.answers;

create policy "read own answers"   on public.answers for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own answers"    on public.answers for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own answers" on public.answers for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own answers" on public.answers for delete to authenticated using ((select auth.uid()) = user_id);

-- Totals only, no names or emails: how many students signed up and how many answers were saved.
-- The site never calls this; it is for you to run in the SQL Editor when you are curious.
-- select (select count(*) from auth.users) as students, (select count(*) from public.answers) as answers;
