-- Messages from the contact form on /kontakt.
--
-- Same rules as `bookings`: Row Level Security is ON with NO policies, so the
-- public (anon) key can neither read nor write. Only the site's server, using
-- the secret key, can. Every message is captured here whether or not the
-- notification email succeeded (see `emailed`).
create table if not exists public.contact_messages (
  id uuid primary key,
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  phone text,
  company text,
  message text not null,
  lang text not null default 'da',
  emailed boolean not null default false
);
alter table public.contact_messages enable row level security;
