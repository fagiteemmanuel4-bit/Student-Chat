create table if not exists public.student_conversations(id uuid primary key default gen_random_uuid(),direct_key text not null unique,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.student_conversation_members(conversation_id uuid not null references public.student_conversations(id) on delete cascade,user_id text not null,joined_at timestamptz not null default now(),last_read_at timestamptz not null default now(),primary key(conversation_id,user_id));
create index if not exists student_conversation_members_user_idx on public.student_conversation_members(user_id,conversation_id);
create table if not exists public.student_messages(id uuid primary key default gen_random_uuid(),conversation_id uuid not null references public.student_conversations(id) on delete cascade,sender_id text not null,body text not null check(char_length(body) between 1 and 5000),created_at timestamptz not null default now());
create index if not exists student_messages_conversation_created_idx on public.student_messages(conversation_id,created_at desc);

create table if not exists public.student_groups (
  conversation_id uuid primary key references public.student_conversations(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '',
  created_by text not null,
  created_at timestamptz not null default now()
);
alter table public.student_conversation_members add column if not exists is_admin boolean not null default false;
create index if not exists student_groups_created_at_idx on public.student_groups(created_at desc);
