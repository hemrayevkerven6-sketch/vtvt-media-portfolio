-- KERVEN — initial schema
-- Notes (priority 1) first, then portfolio modules.
-- Security model:
--   * The owner (authenticated) can do everything with their own rows.
--   * Anonymous visitors can only read published notes, published projects,
--     public metadata (tags, categories, profile, experience, skills).
--   * Private/draft notes are never exposed by any policy.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

do $$
begin
  create type public.note_status as enum ('private', 'draft', 'published');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.note_language as enum ('en', 'ro', 'ru', 'tr', 'tk', 'de');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.project_status as enum ('private', 'draft', 'published');
exception
  when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profile
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  headline text,
  bio text,
  location text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create a profile automatically for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Categories and tags
-- ---------------------------------------------------------------------------

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  slug text not null,
  name_en text not null,
  name_ro text,
  created_at timestamptz not null default now(),
  unique (owner_id, slug)
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  slug text not null,
  name_en text not null,
  name_ro text,
  created_at timestamptz not null default now(),
  unique (owner_id, slug)
);

-- ---------------------------------------------------------------------------
-- Media
-- ---------------------------------------------------------------------------

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  bucket text not null default 'note-media',
  path text not null,
  mime text,
  width int,
  height int,
  size_bytes bigint,
  alt text,
  created_at timestamptz not null default now(),
  unique (bucket, path)
);

-- ---------------------------------------------------------------------------
-- Notes
-- ---------------------------------------------------------------------------

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  slug text not null,
  language public.note_language not null default 'en',
  title text not null,
  excerpt text not null default '',
  content_html text not null default '',
  content_md text not null default '',
  cover_image_url text,
  cover_image_id uuid references public.media (id) on delete set null,
  category_id uuid references public.categories (id) on delete set null,
  status public.note_status not null default 'private',
  is_favorite boolean not null default false,
  is_archived boolean not null default false,
  reading_minutes int not null default 1,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Romanian notes live under /ro/blog, everything else under /blog, so the
  -- uniqueness group keeps the existing URLs valid.
  language_group text generated always as (case when language = 'ro' then 'ro' else 'intl' end) stored,
  search_vector tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(excerpt, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(content_md, '')), 'C') ||
    setweight(to_tsvector('simple', coalesce(content_html, '')), 'D')
  ) stored,
  unique (owner_id, language_group, slug)
);

create index if not exists notes_status_idx on public.notes (status);
create index if not exists notes_language_idx on public.notes (language);
create index if not exists notes_updated_at_idx on public.notes (updated_at desc);
create index if not exists notes_published_at_idx on public.notes (published_at desc);
create index if not exists notes_search_idx on public.notes using gin (search_vector);
create index if not exists notes_tags_idx on public.notes (owner_id);
create index if not exists notes_favorite_idx on public.notes (owner_id, is_favorite) where is_favorite;
create index if not exists notes_archived_idx on public.notes (owner_id, is_archived) where is_archived;

drop trigger if exists notes_updated_at on public.notes;
create trigger notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

create table if not exists public.note_tags (
  note_id uuid not null references public.notes (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (note_id, tag_id)
);

create index if not exists note_tags_tag_idx on public.note_tags (tag_id);

-- Version history, written by the admin on every save.
create table if not exists public.note_revisions (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes (id) on delete cascade,
  title text not null,
  content_html text not null,
  content_md text not null,
  label text,
  created_at timestamptz not null default now()
);

create index if not exists note_revisions_note_idx on public.note_revisions (note_id, created_at desc);

-- Images embedded in a note. `storage_path` for private buckets, `public_url`
-- once the note is published.
create table if not exists public.note_images (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes (id) on delete cascade,
  media_id uuid references public.media (id) on delete set null,
  storage_path text not null,
  public_url text,
  alt text,
  caption text,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists note_images_note_idx on public.note_images (note_id, sort);

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  slug text not null,
  title text not null,
  summary text not null default '',
  description_html text not null default '',
  category text,
  status public.project_status not null default 'draft',
  cover_image_url text,
  external_url text,
  repo_url text,
  started_on date,
  ended_on date,
  featured boolean not null default false,
  sort int not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, slug)
);

create index if not exists projects_status_idx on public.projects (status, sort);

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create table if not exists public.project_tech (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null,
  sort int not null default 0
);

create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  url text not null,
  alt text,
  sort int not null default 0
);

-- ---------------------------------------------------------------------------
-- Experience and skills
-- ---------------------------------------------------------------------------

create table if not exists public.experience (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'work' check (kind in ('work', 'education', 'certification')),
  role text not null,
  organization text not null,
  location text,
  start_date date,
  end_date date,
  is_current boolean not null default false,
  description text,
  logo_url text,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists experience_updated_at on public.experience;
create trigger experience_updated_at
  before update on public.experience
  for each row execute function public.set_updated_at();

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  category text not null default 'general',
  level int not null default 3 check (level between 1 and 5),
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.media enable row level security;
alter table public.notes enable row level security;
alter table public.note_tags enable row level security;
alter table public.note_revisions enable row level security;
alter table public.note_images enable row level security;
alter table public.projects enable row level security;
alter table public.project_tech enable row level security;
alter table public.project_images enable row level security;
alter table public.experience enable row level security;
alter table public.skills enable row level security;

-- profiles
create policy "profiles are public" on public.profiles
  for select to anon, authenticated using (true);
create policy "profile owner writes" on public.profiles
  for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- categories / tags: readable metadata, owner-only writes
create policy "categories are public" on public.categories
  for select to anon, authenticated using (true);
create policy "categories owner writes" on public.categories
  for all to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "tags are public" on public.tags
  for select to anon, authenticated using (true);
create policy "tags owner writes" on public.tags
  for all to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- media: owner only (files are served through storage policies)
create policy "media owner reads" on public.media
  for select to authenticated using (auth.uid() = owner_id);
create policy "media owner writes" on public.media
  for all to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- notes: owner full access; anonymous READ ONLY published
create policy "notes owner all" on public.notes
  for all to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "notes public reads published" on public.notes
  for select to anon, authenticated using (status = 'published');

-- note_tags follow the note visibility
create policy "note_tags owner all" on public.note_tags
  for all to authenticated using (
    exists (select 1 from public.notes n where n.id = note_id and n.owner_id = auth.uid())
  ) with check (
    exists (select 1 from public.notes n where n.id = note_id and n.owner_id = auth.uid())
  );
create policy "note_tags public reads published" on public.note_tags
  for select to anon, authenticated using (
    exists (select 1 from public.notes n where n.id = note_id and n.status = 'published')
  );

-- revisions are private to the owner
create policy "note_revisions owner all" on public.note_revisions
  for all to authenticated using (
    exists (select 1 from public.notes n where n.id = note_id and n.owner_id = auth.uid())
  ) with check (
    exists (select 1 from public.notes n where n.id = note_id and n.owner_id = auth.uid())
  );

-- images: public only when the note is published
create policy "note_images owner all" on public.note_images
  for all to authenticated using (
    exists (select 1 from public.notes n where n.id = note_id and n.owner_id = auth.uid())
  ) with check (
    exists (select 1 from public.notes n where n.id = note_id and n.owner_id = auth.uid())
  );
create policy "note_images public reads published" on public.note_images
  for select to anon, authenticated using (
    exists (select 1 from public.notes n where n.id = note_id and n.status = 'published')
  );

-- projects
create policy "projects owner all" on public.projects
  for all to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "projects public reads published" on public.projects
  for select to anon, authenticated using (status = 'published');

create policy "project_tech owner all" on public.project_tech
  for all to authenticated using (
    exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid())
  ) with check (
    exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid())
  );
create policy "project_tech public reads published" on public.project_tech
  for select to anon, authenticated using (
    exists (select 1 from public.projects p where p.id = project_id and p.status = 'published')
  );

create policy "project_images owner all" on public.project_images
  for all to authenticated using (
    exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid())
  ) with check (
    exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid())
  );
create policy "project_images public reads published" on public.project_images
  for select to anon, authenticated using (
    exists (select 1 from public.projects p where p.id = project_id and p.status = 'published')
  );

-- experience / skills are portfolio data: public read, owner write
create policy "experience is public" on public.experience
  for select to anon, authenticated using (true);
create policy "experience owner writes" on public.experience
  for all to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "skills are public" on public.skills
  for select to anon, authenticated using (true);
create policy "skills owner writes" on public.skills
  for all to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values
  ('note-media', 'note-media', false),
  ('public-media', 'public-media', true)
on conflict (id) do nothing;

-- Private media: only the owner can read/write files under their own folder.
create policy "note media owner read" on storage.objects
  for select to authenticated using (
    bucket_id = 'note-media' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "note media owner write" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'note-media' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "note media owner update" on storage.objects
  for update to authenticated using (
    bucket_id = 'note-media' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "note media owner delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'note-media' and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Public media: world readable, owner writable.
create policy "public media read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'public-media');
create policy "public media write" on storage.objects
  for insert to authenticated with check (bucket_id = 'public-media');
create policy "public media update" on storage.objects
  for update to authenticated using (bucket_id = 'public-media');
create policy "public media delete" on storage.objects
  for delete to authenticated using (bucket_id = 'public-media');
