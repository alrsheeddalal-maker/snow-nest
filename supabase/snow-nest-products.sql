-- Run this once in the Supabase SQL Editor to create and seed the Snow Nest catalog.
-- The app uses only server-side SUPABASE_URL and SUPABASE_ANON_KEY secrets for read-only access.

create table if not exists public.snow_nest_products (
  id text primary key,
  name text not null,
  category text not null check (category in ('Jackets', 'Pants', 'Gloves', 'Goggles', 'Helmets', 'Boots', 'Skis')),
  price numeric(10, 2) not null check (price >= 0),
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  detail text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0
);

alter table public.snow_nest_products enable row level security;

grant usage on schema public to anon, authenticated;
grant select on table public.snow_nest_products to anon, authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'snow_nest_products'
      and policyname = 'snow_nest_public_read_active_products'
  ) then
    create policy snow_nest_public_read_active_products
      on public.snow_nest_products
      for select
      to anon, authenticated
      using (is_active = true);
  end if;
end
$$;

insert into public.snow_nest_products (id, name, category, price, color, detail, sort_order)
values
  ('cloudline-shell', 'Cloudline Shell Jacket', 'Jackets', 68.50, '#9bcde4', 'Storm-ready, softly lined', 10),
  ('alpine-down', 'Alpine Down Jacket', 'Jackets', 84.75, '#c3d9e8', 'Warmth for quiet chairlifts', 20),
  ('ridge-pant', 'Ridge Insulated Pants', 'Pants', 47.25, '#a5b8ce', 'Easy movement, dry finish', 30),
  ('first-chair-gloves', 'First Chair Gloves', 'Gloves', 18.90, '#d0b4b5', 'Soft fleece, sure grip', 40),
  ('bluebird-goggles', 'Bluebird Goggles', 'Goggles', 26.40, '#8ec9e8', 'Wide-view mirrored lens', 50),
  ('summit-helmet', 'Summit MIPS Helmet', 'Helmets', 39.80, '#d9e8ef', 'Lightweight, snug fit', 60),
  ('snow-day-boots', 'Snow Day Boots', 'Boots', 56.25, '#c7d4e0', 'All-day comfort and control', 70),
  ('little-alps-skis', 'Little Alps All-Mountain Skis', 'Skis', 112.00, '#b1d8e9', 'A steady turn, wherever you roam', 80)
on conflict (id) do nothing;
