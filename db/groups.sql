-- Run after db/chat.sql.
create table if not exists public.student_groups (
  conversation_id uuid primary key references public.student_conversations(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '',
  created_by text not null,
  created_at timestamptz not null default now()
);
alter table public.student_conversation_members
  add column if not exists is_admin boolean not null default false;
create index if not exists student_groups_created_at_idx
  on public.student_groups(created_at desc);
