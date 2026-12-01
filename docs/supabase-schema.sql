-- UrbanPulse Belagavi Community + Events Hub Supabase Schema
-- Run this in your Supabase SQL Editor when enabling Supabase persistence.
-- Enables Row Level Security (RLS) so authenticated users edit only their own rows.

create extension if not exists "uuid-ossp";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key default uuid_generate_v4(),
  auth_uid uuid unique references auth.users(id) on delete cascade,
  username text unique not null,
  name text not null,
  branch text default '',
  year text default '',
  college text default '',
  headline text default '',
  bio text default '',
  avatar_url text default '',
  skills text[] default '{}',
  interests text[] default '{}',
  projects jsonb default '[]'::jsonb,
  experience jsonb default '[]'::jsonb,
  achievements text[] default '{}',
  open_to_collaborate boolean default true,
  role text default 'member' check (role in ('member', 'moderator', 'admin')),
  is_18_plus boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Follows
create table if not exists public.follows (
  follower_username text not null references public.profiles(username) on delete cascade,
  following_username text not null references public.profiles(username) on delete cascade,
  created_at timestamptz default now(),
  primary key (follower_username, following_username)
);

-- 3. Community Posts
create table if not exists public.posts (
  id text primary key,
  author_username text not null references public.profiles(username) on delete cascade,
  type text not null check (type in ('ticket', 'project', 'meetup', 'ask')),
  title text not null,
  body text not null,
  area text default '',
  venue text default '',
  lat double precision,
  lng double precision,
  event_time timestamptz,
  tags text[] default '{}',
  status text default 'open' check (status in ('open', 'filled', 'closed')),
  meta jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

-- 4. Comments
create table if not exists public.comments (
  id text primary key,
  post_id text not null references public.posts(id) on delete cascade,
  author_username text not null references public.profiles(username) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);

-- 5. Likes
create table if not exists public.likes (
  post_id text not null references public.posts(id) on delete cascade,
  username text not null references public.profiles(username) on delete cascade,
  created_at timestamptz default now(),
  primary key (post_id, username)
);

-- 6. Events (Approved Events Hub)
create table if not exists public.events (
  id text primary key,
  title text not null,
  category text not null,
  start_datetime timestamptz not null,
  end_datetime timestamptz not null,
  area text default '',
  venue text not null,
  lat double precision not null,
  lng double precision not null,
  organiser text default '',
  description text default '',
  link text default '',
  image text default '',
  price_type text default 'free' check (price_type in ('free', 'paid')),
  price_amount numeric default 0,
  source text default 'Direct' check (source in ('Instagram', 'LinkedIn', 'Devfolio', 'Unstop', 'Direct', 'Campus')),
  expected_size text default 'medium' check (expected_size in ('small', 'medium', 'large', 'very large')),
  expected_attendance integer default 150,
  status text default 'approved' check (status in ('approved', 'pending', 'rejected')),
  submitted_by text default '',
  interested_users text[] default '{}',
  created_at timestamptz default now()
);

-- 7. Event Submissions Queue
create table if not exists public.event_submissions (
  id text primary key,
  submitted_by text not null,
  payload jsonb not null,
  status text default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz default now()
);

-- 8. Reports (Moderation Queue)
create table if not exists public.reports (
  id text primary key,
  reporter_username text not null,
  target_type text not null check (target_type in ('post', 'profile', 'message', 'event')),
  target_id text not null,
  reason text not null,
  status text default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz default now()
);

-- 9. Rooms & Room Messages
create table if not exists public.rooms (
  id text primary key,
  slug text unique not null,
  name text not null,
  topic text default '',
  event_id text,
  is_auto_event boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.room_messages (
  id text primary key,
  room_id text not null references public.rooms(id) on delete cascade,
  author_username text not null,
  body text not null,
  reply_to_id text,
  reactions jsonb default '{}'::jsonb,
  mentions text[] default '{}',
  created_at timestamptz default now()
);

-- 10. Direct Messages
create table if not exists public.dm_threads (
  id text primary key,
  participants text[] not null,
  last_message text default '',
  last_message_at timestamptz default now()
);

create table if not exists public.dm_messages (
  id text primary key,
  thread_id text not null references public.dm_threads(id) on delete cascade,
  sender_username text not null,
  recipient_username text not null,
  body text not null,
  read boolean default false,
  created_at timestamptz default now()
);

-- 11. Notifications
create table if not exists public.notifications (
  id text primary key,
  recipient_username text not null,
  type text not null,
  title text not null,
  body text not null,
  target_id text,
  read boolean default false,
  created_at timestamptz default now()
);

-- =====================================================================
-- Row Level Security (RLS)
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.events enable row level security;
alter table public.event_submissions enable row level security;
alter table public.reports enable row level security;
alter table public.rooms enable row level security;
alter table public.room_messages enable row level security;
alter table public.dm_threads enable row level security;
alter table public.dm_messages enable row level security;
alter table public.notifications enable row level security;

-- Helper function returning current user's username
create or replace function public.current_username()
returns text language sql stable security definer as $$
  select username from public.profiles where auth_uid = auth.uid() limit 1;
$$;

-- Profiles: public read, users edit only their own row
create policy "profiles_select_all" on public.profiles for select using (true);
create policy "profiles_insert_own" on public.profiles for insert with check (auth_uid = auth.uid());
create policy "profiles_update_own" on public.profiles for update using (auth_uid = auth.uid());

-- Follows: public read, follower edits own rows
create policy "follows_select_all" on public.follows for select using (true);
create policy "follows_insert_own" on public.follows for insert with check (follower_username = public.current_username());
create policy "follows_delete_own" on public.follows for delete using (follower_username = public.current_username());

-- Posts: public read, author creates/edits/deletes own
create policy "posts_select_all" on public.posts for select using (true);
create policy "posts_insert_own" on public.posts for insert with check (author_username = public.current_username());
create policy "posts_update_own" on public.posts for update using (author_username = public.current_username());
create policy "posts_delete_own" on public.posts for delete using (author_username = public.current_username());

-- Comments: public read, author creates/deletes own
create policy "comments_select_all" on public.comments for select using (true);
create policy "comments_insert_own" on public.comments for insert with check (author_username = public.current_username());
create policy "comments_delete_own" on public.comments for delete using (author_username = public.current_username());

-- Likes: public read, user toggles own
create policy "likes_select_all" on public.likes for select using (true);
create policy "likes_insert_own" on public.likes for insert with check (username = public.current_username());
create policy "likes_delete_own" on public.likes for delete using (username = public.current_username());

-- Events: public read approved; authenticated users can update interested_users or moderators manage
create policy "events_select_approved" on public.events for select using (status = 'approved' or submitted_by = public.current_username());
create policy "events_insert_mod" on public.events for insert with check (
  exists (select 1 from public.profiles where auth_uid = auth.uid() and role in ('admin', 'moderator'))
);
create policy "events_update_mod" on public.events for update using (
  exists (select 1 from public.profiles where auth_uid = auth.uid() and role in ('admin', 'moderator'))
);

-- Event submissions: submitter or moderator can view; submitter inserts own; moderator reviews
create policy "submissions_select_own_or_mod" on public.event_submissions for select using (
  submitted_by = public.current_username() or
  exists (select 1 from public.profiles where auth_uid = auth.uid() and role in ('admin', 'moderator'))
);
create policy "submissions_insert_own" on public.event_submissions for insert with check (submitted_by = public.current_username());
create policy "submissions_update_mod" on public.event_submissions for update using (
  exists (select 1 from public.profiles where auth_uid = auth.uid() and role in ('admin', 'moderator'))
);

-- Reports: reporter or moderator reads; authenticated user inserts own; moderator resolves
create policy "reports_select_mod" on public.reports for select using (
  reporter_username = public.current_username() or
  exists (select 1 from public.profiles where auth_uid = auth.uid() and role in ('admin', 'moderator'))
);
create policy "reports_insert_own" on public.reports for insert with check (reporter_username = public.current_username());
create policy "reports_update_mod" on public.reports for update using (
  exists (select 1 from public.profiles where auth_uid = auth.uid() and role in ('admin', 'moderator'))
);

-- Rooms & messages
create policy "rooms_select_all" on public.rooms for select using (true);
create policy "room_msgs_select_all" on public.room_messages for select using (true);
create policy "room_msgs_insert_own" on public.room_messages for insert with check (author_username = public.current_username());

-- Direct Messages: only participants see/insert
create policy "dm_threads_participants" on public.dm_threads for all using (public.current_username() = any(participants));
create policy "dm_messages_participants" on public.dm_messages for select using (
  sender_username = public.current_username() or recipient_username = public.current_username()
);
create policy "dm_messages_insert_own" on public.dm_messages for insert with check (sender_username = public.current_username());
create policy "dm_messages_update_recipient" on public.dm_messages for update using (recipient_username = public.current_username());

-- Notifications: recipient only
create policy "notifications_own" on public.notifications for all using (recipient_username = public.current_username());
