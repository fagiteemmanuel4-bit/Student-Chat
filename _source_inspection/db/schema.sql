create table if not exists schools (
  id serial primary key,
  name text not null unique,
  short_name text,
  type text not null default 'university', -- university | polytechnic | college_of_education | other
  ownership text,                           -- federal | state | private
  state text,
  domain text,                              -- website domain, used for the favicon
  created_at timestamptz default now()
);
create index if not exists schools_name_idx on schools (lower(name));
create table if not exists options (
  kind text not null,                       -- levels | departments | genders
  value text not null,
  sort int not null default 0,
  primary key (kind, value)
);
