-- Virtus Nordic site tables. Ported from the old Cloudflare D1 schema
-- (migrations/0002_bookings.sql, 0003_pageviews.sql): same columns, same rules.
--
-- Row Level Security is ON with NO policies: the public (anon) key can neither
-- read nor write. Only the site's server, using the secret key, can.

-- Booking requests from the "Book et møde" flow. Every booking is captured here
-- regardless of whether the notification email succeeded (see `emailed`).
create table if not exists public.bookings (
  id uuid primary key,
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  phone text,
  company text,
  preferred_date date not null,
  timeslot text not null,
  message text,
  lang text not null default 'da',
  emailed boolean not null default false
);
alter table public.bookings enable row level security;

-- Page views, recorded by the site itself. Deliberately stores NOTHING that
-- identifies a person: no IP, no user agent, no cookie, no visitor id.
-- `referrer_host` is a hostname only, never a full URL.
create table if not exists public.pageviews (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  path text not null,
  lang text not null default 'da',
  device text not null default 'desktop', -- 'mobile' | 'tablet' | 'desktop'
  referrer_host text
);
alter table public.pageviews enable row level security;

create index if not exists idx_pageviews_created_at on public.pageviews (created_at);
create index if not exists idx_pageviews_path on public.pageviews (path);
