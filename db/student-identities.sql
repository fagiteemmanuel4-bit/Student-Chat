-- Stable public-facing student IDs for all registered profiles.
-- Run after the Student Chat profiles table exists.
create sequence if not exists public.student_id_seq start with 1;
alter table public.profiles add column if not exists student_id text;
update public.profiles
set student_id = 'STU-' || lpad(nextval('public.student_id_seq')::text, 6, '0')
where student_id is null or btrim(student_id) = '';
create unique index if not exists profiles_student_id_unique
  on public.profiles(student_id);
alter table public.profiles
  alter column student_id set default ('STU-' || lpad(nextval('public.student_id_seq')::text, 6, '0'));
alter table public.profiles alter column student_id set not null;
