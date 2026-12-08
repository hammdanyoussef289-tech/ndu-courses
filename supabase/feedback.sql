-- Feedback from students: anyone on the site can send a note; nobody can read notes
-- through the site. You read them in Table Editor > feedback, and each one is emailed
-- to you through Brevo.
--
-- Before running this file, store three values in the Vault (run once, in the SQL Editor,
-- with your own values; they stay in your project and never go into the site's code):
--   select vault.create_secret('<your Brevo API key>', 'brevo_api_key');
--   select vault.create_secret('<the email that receives the notes>', 'feedback_to');
--   select vault.create_secret('<the sender email verified in Brevo>', 'feedback_from');

create extension if not exists pg_net;

create table if not exists public.feedback (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind       text not null default 'other' check (kind in ('idea', 'error', 'other')),
  page       text check (char_length(page) <= 200),
  name       text check (char_length(name) <= 80),
  reply_to   text check (char_length(reply_to) <= 120),
  body       text not null check (char_length(btrim(body)) between 5 and 2000),
  user_id    uuid default auth.uid(),
  mailed     boolean not null default false
);

alter table public.feedback enable row level security;

-- Visitors and signed-in students may only add a note, never read, change or delete one.
revoke all on public.feedback from anon, authenticated;
grant insert (kind, page, name, reply_to, body) on public.feedback to anon, authenticated;

drop policy if exists "anyone can send feedback" on public.feedback;
create policy "anyone can send feedback" on public.feedback for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

-- Flood guard: at most 30 notes in any 10 minutes across the whole site.
create or replace function public.feedback_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.feedback where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'too many notes, try again later';
  end if;
  return new;
end $$;

drop trigger if exists feedback_guard on public.feedback;
create trigger feedback_guard before insert on public.feedback
  for each row execute function public.feedback_guard();

-- Email each new note to you (plain text, so nothing a student types can run as HTML).
create or replace function public.feedback_mail() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  k text; to_addr text; from_addr text; kind_ar text;
begin
  select decrypted_secret into k         from vault.decrypted_secrets where name = 'brevo_api_key';
  select decrypted_secret into to_addr   from vault.decrypted_secrets where name = 'feedback_to';
  select decrypted_secret into from_addr from vault.decrypted_secrets where name = 'feedback_from';
  if k is null or to_addr is null or from_addr is null then return new; end if;
  kind_ar := case new.kind when 'idea' then 'اقتراح' when 'error' then 'خطأ في المحتوى' else 'ملاحظة' end;
  perform net.http_post(
    url     := 'https://api.brevo.com/v3/smtp/email',
    headers := jsonb_build_object('api-key', k, 'content-type', 'application/json', 'accept', 'application/json'),
    body    := jsonb_build_object(
      'sender',  jsonb_build_object('name', 'مكتبة المقررات', 'email', from_addr),
      'to',      jsonb_build_array(jsonb_build_object('email', to_addr)),
      'subject', kind_ar || ' جديدة من الموقع (#' || new.id || ')',
      'textContent',
        'النوع: ' || kind_ar || E'\n' ||
        'الاسم: ' || coalesce(nullif(new.name, ''), 'لم يذكر') || E'\n' ||
        'للرد: '  || coalesce(nullif(new.reply_to, ''), 'لم يذكر') || E'\n' ||
        'الصفحة: ' || coalesce(nullif(new.page, ''), '-') || E'\n' ||
        'الوقت: ' || to_char(new.created_at at time zone 'Asia/Riyadh', 'YYYY-MM-DD HH24:MI') || E'\n\n' ||
        new.body
    )
  );
  update public.feedback set mailed = true where id = new.id;
  return new;
end $$;

drop trigger if exists feedback_mail on public.feedback;
create trigger feedback_mail after insert on public.feedback
  for each row execute function public.feedback_mail();

-- To read your notes in the SQL Editor:
-- select created_at at time zone 'Asia/Riyadh' as at, kind, name, reply_to, page, body from public.feedback order by id desc;
