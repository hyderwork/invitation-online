-- Everly initial platform schema. PostgreSQL 17 / Supabase.
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 120),
  avatar_url text,
  preferred_locale text not null default 'en' check (preferred_locale in ('en', 'ur')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 120),
  category text not null check (category in ('luxury-royal','floral-romantic','south-asian','illustrated-artistic','modern-editorial','destination')),
  description text not null default '',
  thumbnail_url text,
  preview_images jsonb not null default '[]'::jsonb check (jsonb_typeof(preview_images) = 'array'),
  design_config jsonb not null default '{}'::jsonb check (jsonb_typeof(design_config) = 'object'),
  is_premium boolean not null default false,
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  template_id uuid references public.templates(id) on delete set null,
  slug text unique check (slug is null or slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null default 'Our Wedding Invitation' check (char_length(title) between 1 and 160),
  locale text not null default 'en' check (locale in ('en','ur')),
  direction text not null default 'ltr' check (direction in ('ltr','rtl')),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  document_version integer not null default 1 check (document_version > 0),
  document jsonb not null default '{}'::jsonb check (jsonb_typeof(document) = 'object'),
  timezone text not null default 'Asia/Karachi',
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  published_at timestamptz,
  hosting_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint published_invitation_has_slug check (status <> 'published' or slug is not null)
);
create index invitations_owner_updated_idx on public.invitations (owner_id, updated_at desc);
create index invitations_public_slug_idx on public.invitations (slug) where status = 'published';
create index invitations_template_idx on public.invitations (template_id);

create table public.invitation_events (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  starts_at timestamptz,
  venue_name text,
  venue_address text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index invitation_events_invitation_idx on public.invitation_events (invitation_id, sort_order);

create table public.invitation_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  invitation_id uuid references public.invitations(id) on delete cascade,
  bucket_id text not null default 'everly-user-assets',
  object_path text not null,
  original_filename text not null default '',
  mime_type text not null,
  byte_size bigint not null check (byte_size > 0),
  width integer,
  height integer,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  unique (bucket_id, object_path)
);
create index invitation_assets_owner_idx on public.invitation_assets (owner_id, created_at desc);
create index invitation_assets_invitation_idx on public.invitation_assets (invitation_id);

create table public.invitation_guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 160),
  email text,
  phone text,
  party_size integer not null default 1 check (party_size between 1 and 20),
  invite_code_hash text unique,
  invited_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index invitation_guests_owner_idx on public.invitation_guests (owner_id, invitation_id);
create index invitation_guests_invitation_idx on public.invitation_guests (invitation_id);

create table public.rsvp_responses (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_id uuid references public.invitation_guests(id) on delete set null,
  guest_name text not null check (char_length(guest_name) between 1 and 160),
  email text,
  phone text,
  attending boolean not null,
  attendee_count integer not null default 1 check (attendee_count between 0 and 20),
  dietary_requirements text,
  note text,
  responded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index rsvp_responses_invitation_idx on public.rsvp_responses (invitation_id, responded_at desc);
create unique index rsvp_responses_guest_unique_idx on public.rsvp_responses (guest_id) where guest_id is not null;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  invitation_id uuid references public.invitations(id) on delete set null,
  order_number text not null unique,
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded','cancelled')),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  package_snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(package_snapshot) = 'object'),
  payment_provider text,
  provider_reference text,
  paid_at timestamptz,
  hosting_starts_at timestamptz,
  hosting_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (discount_minor <= subtotal_minor),
  check (total_minor = subtotal_minor - discount_minor)
);
create index orders_user_created_idx on public.orders (user_id, created_at desc);

create table public.custom_design_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  contact_name text not null check (char_length(contact_name) between 1 and 160),
  contact_email text not null,
  contact_phone text,
  budget_minor bigint check (budget_minor is null or budget_minor >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  brief text not null check (char_length(brief) between 10 and 10000),
  reference_urls jsonb not null default '[]'::jsonb check (jsonb_typeof(reference_urls) = 'array'),
  status text not null default 'submitted' check (status in ('submitted','reviewing','in_progress','preview_ready','revision_requested','approved','delivered','cancelled')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index custom_design_requests_user_idx on public.custom_design_requests (user_id, created_at desc);
create index custom_design_requests_status_idx on public.custom_design_requests (status, created_at desc);

do $$
declare table_name text;
begin
  foreach table_name in array array['profiles','templates','invitations','invitation_events','invitation_guests','rsvp_responses','orders','custom_design_requests']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function private.set_updated_at()', table_name);
  end loop;
end;
$$;

alter table public.profiles enable row level security;
alter table public.templates enable row level security;
alter table public.invitations enable row level security;
alter table public.invitation_events enable row level security;
alter table public.invitation_assets enable row level security;
alter table public.invitation_guests enable row level security;
alter table public.rsvp_responses enable row level security;
alter table public.orders enable row level security;
alter table public.custom_design_requests enable row level security;

create policy "profile_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profile_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "templates_read_published" on public.templates for select to anon, authenticated using (is_published or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "templates_admin_insert" on public.templates for insert to authenticated with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "templates_admin_update" on public.templates for update to authenticated using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "templates_admin_delete" on public.templates for delete to authenticated using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "invitations_read_published_or_owned" on public.invitations for select to anon, authenticated using (status = 'published' or (select auth.uid()) = owner_id);
create policy "invitations_insert_own" on public.invitations for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "invitations_update_own" on public.invitations for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "invitations_delete_own" on public.invitations for delete to authenticated using ((select auth.uid()) = owner_id);

create policy "invitation_events_read_visible_parent" on public.invitation_events for select to anon, authenticated using (
  exists (select 1 from public.invitations i where i.id = invitation_id and (i.status = 'published' or i.owner_id = (select auth.uid())))
);
create policy "invitation_events_insert_owned_parent" on public.invitation_events for insert to authenticated with check (
  exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid()))
);
create policy "invitation_events_update_owned_parent" on public.invitation_events for update to authenticated using (
  exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid()))
) with check (
  exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid()))
);
create policy "invitation_events_delete_owned_parent" on public.invitation_events for delete to authenticated using (
  exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid()))
);

create policy "assets_select_own" on public.invitation_assets for select to authenticated using ((select auth.uid()) = owner_id);
create policy "assets_insert_own" on public.invitation_assets for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "assets_update_own" on public.invitation_assets for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "assets_delete_own" on public.invitation_assets for delete to authenticated using ((select auth.uid()) = owner_id);

create policy "guests_select_own" on public.invitation_guests for select to authenticated using ((select auth.uid()) = owner_id);
create policy "guests_insert_own" on public.invitation_guests for insert to authenticated with check (
  (select auth.uid()) = owner_id and exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid()))
);
create policy "guests_update_own" on public.invitation_guests for update to authenticated using ((select auth.uid()) = owner_id) with check (
  (select auth.uid()) = owner_id and exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid()))
);
create policy "guests_delete_own" on public.invitation_guests for delete to authenticated using ((select auth.uid()) = owner_id);

create policy "rsvp_owner_read" on public.rsvp_responses for select to authenticated using (
  exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid()))
);
create policy "rsvp_owner_update" on public.rsvp_responses for update to authenticated using (
  exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid()))
) with check (
  exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = (select auth.uid()))
);

create policy "orders_read_own" on public.orders for select to authenticated using ((select auth.uid()) = user_id);

create policy "custom_requests_read_own" on public.custom_design_requests for select to authenticated using ((select auth.uid()) = user_id);
create policy "custom_requests_admin_read" on public.custom_design_requests for select to authenticated using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "custom_requests_admin_update" on public.custom_design_requests for update to authenticated using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('everly-user-assets', 'everly-user-assets', false, 20971520, array['image/jpeg','image/png','image/webp','image/avif']),
  ('everly-template-assets', 'everly-template-assets', true, 31457280, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;

create policy "user_assets_read_own" on storage.objects for select to authenticated using (
  bucket_id = 'everly-user-assets' and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy "user_assets_insert_own" on storage.objects for insert to authenticated with check (
  bucket_id = 'everly-user-assets' and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy "user_assets_update_own" on storage.objects for update to authenticated using (
  bucket_id = 'everly-user-assets' and (storage.foldername(name))[1] = (select auth.uid())::text
) with check (
  bucket_id = 'everly-user-assets' and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy "user_assets_delete_own" on storage.objects for delete to authenticated using (
  bucket_id = 'everly-user-assets' and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "template_assets_public_read" on storage.objects for select to anon, authenticated using (bucket_id = 'everly-template-assets');
create policy "template_assets_admin_insert" on storage.objects for insert to authenticated with check (
  bucket_id = 'everly-template-assets' and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);
create policy "template_assets_admin_update" on storage.objects for update to authenticated using (
  bucket_id = 'everly-template-assets' and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
) with check (
  bucket_id = 'everly-template-assets' and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);
create policy "template_assets_admin_delete" on storage.objects for delete to authenticated using (
  bucket_id = 'everly-template-assets' and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);
