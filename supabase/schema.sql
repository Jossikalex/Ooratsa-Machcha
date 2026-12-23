-- ============================================================================
--  Ella Kitchen Café — Supabase schema
--  Paste this whole file into the Supabase SQL editor and run it once.
--
--  Includes:
--    • profiles, categories, foods, orders, order_items, complaints
--    • customer / admin / manager roles
--    • payment methods and order tracking
--    • row level security for every table
--    • a public "menu-images" storage bucket for menu photo uploads
--    • sample Traditional Ethiopian, Fast Food and Drinks menu items
-- ============================================================================

create extension if not exists pgcrypto;

-- Enums ---------------------------------------------------------------------
do $$
begin
  create type public.user_role as enum ('customer', 'admin', 'manager');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.order_status as enum ('pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.order_type as enum ('dine_in', 'takeaway');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.complaint_status as enum ('open', 'in_progress', 'resolved');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.payment_method as enum ('cash', 'cbe_birr', 'telebirr');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.payment_status as enum ('unpaid', 'pending', 'paid', 'failed', 'refunded');
exception when duplicate_object then null;
end $$;

-- Tables ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '',
  phone text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  image_url text,
  sort_order integer not null default 0,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  name text not null,
  description text,
  price numeric(10, 2) not null check (price >= 0),
  image_url text,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  status public.order_status not null default 'pending',
  order_type public.order_type not null default 'dine_in',
  table_number text,
  phone text,
  notes text,
  subtotal numeric(10, 2) not null default 0 check (subtotal >= 0),
  total numeric(10, 2) not null default 0 check (total >= 0),
  payment_method public.payment_method not null default 'cash',
  payment_reference text,
  guest_name text,
  guest_email text,
  guest_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe upgrade path if the orders table already existed.
alter table public.orders
  add column if not exists payment_status public.payment_status not null default 'pending';
alter table public.orders
  add column if not exists guest_name text;
alter table public.orders
  add column if not exists guest_email text;
alter table public.orders
  add column if not exists guest_token uuid not null default gen_random_uuid();
alter table public.orders
  alter column user_id drop not null;
alter table public.categories
  add column if not exists is_featured boolean not null default false;
alter table public.foods
  add column if not exists is_featured boolean not null default false;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  food_id uuid references public.foods (id) on delete set null,
  name text not null,
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0)
);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  order_id uuid references public.orders (id) on delete set null,
  subject text not null,
  message text not null,
  status public.complaint_status not null default 'open',
  response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Immutable status history for every order, written by a trigger.
create table if not exists public.order_tracking (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  note text,
  actor_id uuid,
  created_at timestamptz not null default now()
);

-- One review per dish per delivered order.
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  food_id uuid not null references public.foods (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  author_name text not null default 'Customer',
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  unique (order_id, food_id)
);

-- Outbox for customer notifications (email/SMS). Written by the app and sent
-- by /api/orders/notify using Resend when RESEND_API_KEY is configured.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders (id) on delete cascade,
  channel text not null default 'email',
  recipient text,
  subject text,
  body text,
  status text not null default 'queued',
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists foods_category_id_idx on public.foods (category_id);
create index if not exists complaints_status_idx on public.complaints (status);
create index if not exists order_tracking_order_id_idx on public.order_tracking (order_id, created_at);
create unique index if not exists orders_guest_token_idx on public.orders (guest_token);
create index if not exists reviews_food_id_idx on public.reviews (food_id);
create index if not exists reviews_user_id_idx on public.reviews (user_id);
create index if not exists notifications_order_id_idx on public.notifications (order_id);
create index if not exists notifications_status_idx on public.notifications (status);

-- Helper functions -----------------------------------------------------------
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('admin', 'manager'), false);
$$;

-- Staff who work the floor and may update any order.
create or replace function public.is_operations_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('admin', 'manager'), false);
$$;

create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() is null for service-role / SQL editor operations, so allow those.
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only administrators can change user roles';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- New auth user -> profile ---------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Development convenience: confirm new email accounts immediately so users can
-- sign in with their password right after registration. Remove this trigger
-- before production if email verification is required.
create or replace function public.auto_confirm_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  update auth.users
  set email_confirmed_at = coalesce(email_confirmed_at, now()),
      confirmation_token = '',
      email_change = '',
      email_change_token_new = '',
      recovery_token = ''
  where id = new.id
    and email_confirmed_at is null;

  -- Older Supabase projects also expose a generic confirmed_at column.
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'auth'
      and table_name = 'users'
      and column_name = 'confirmed_at'
  ) then
    execute format(
      'update auth.users set confirmed_at = now() where id = %L and confirmed_at is null',
      new.id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists auto_confirm_auth_users on auth.users;
create trigger auto_confirm_auth_users
  after insert on auth.users
  for each row execute function public.auto_confirm_auth_user();

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

drop trigger if exists orders_touch_updated_at on public.orders;
create trigger orders_touch_updated_at
  before update on public.orders
  for each row execute function public.touch_updated_at();

-- Order status history -------------------------------------------------------
create or replace function public.log_order_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_tracking (order_id, status, note, actor_id)
    values (new.id, new.status, 'Order placed', auth.uid());
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.order_tracking (order_id, status, note, actor_id)
    values (new.id, new.status, null, auth.uid());
  end if;

  return new;
end;
$$;

drop trigger if exists orders_log_activity on public.orders;
create trigger orders_log_activity
  after insert or update of status on public.orders
  for each row execute function public.log_order_activity();

-- Guest checkout -------------------------------------------------------------
-- Guests never get direct table access. These security-definer functions take
-- an unguessable token instead of a session.
create or replace function public.create_guest_order(
  p_order jsonb,
  p_items jsonb
)
returns table (order_id uuid, access_token uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_token uuid := gen_random_uuid();
  v_type public.order_type := coalesce((p_order ->> 'order_type')::public.order_type, 'takeaway');
  v_method public.payment_method := coalesce((p_order ->> 'payment_method')::public.payment_method, 'cash');
  v_payment_status public.payment_status;
  v_subtotal numeric(10, 2) := 0;
  v_total numeric(10, 2);
  v_item jsonb;
  v_food public.foods;
  v_quantity integer;
begin
  if coalesce(trim(p_order ->> 'guest_name'), '') = '' then
    raise exception 'Please enter your name.';
  end if;

  if coalesce(trim(p_order ->> 'phone'), '') = '' then
    raise exception 'Please enter a phone number.';
  end if;
  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_quantity := greatest(1, least(coalesce((v_item ->> 'quantity')::integer, 1), 50));
    select * into v_food
    from public.foods
    where id = (v_item ->> 'food_id')::uuid and is_available;

    if not found then
      raise exception 'An item in your cart is no longer available.';
    end if;

    v_subtotal := v_subtotal + (v_food.price * v_quantity);
  end loop;

  v_total := v_subtotal;
  v_payment_status := case
    when v_method = 'cash' then 'unpaid'::public.payment_status
    else 'pending'::public.payment_status
  end;

  insert into public.orders (
    user_id, status, order_type, table_number, phone, notes,
    subtotal, total, payment_method, payment_status,
    payment_reference,
    guest_name, guest_email, guest_token
  )
  values (
    null,
    'pending',
    v_type,
    nullif(trim(p_order ->> 'table_number'), ''),
    nullif(trim(p_order ->> 'phone'), ''),
    nullif(trim(p_order ->> 'notes'), ''),
    v_subtotal,
    v_total,
    v_method,
    v_payment_status,
    nullif(trim(p_order ->> 'payment_reference'), ''),
    trim(p_order ->> 'guest_name'),
    nullif(lower(trim(p_order ->> 'guest_email')), ''),
    v_token
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_quantity := greatest(1, least(coalesce((v_item ->> 'quantity')::integer, 1), 50));
    select * into v_food
    from public.foods
    where id = (v_item ->> 'food_id')::uuid;

    insert into public.order_items (order_id, food_id, name, unit_price, quantity)
    values (v_order_id, v_food.id, v_food.name, v_food.price, v_quantity);
  end loop;

  return query select v_order_id, v_token;
end;
$$;

create or replace function public.cancel_guest_order(
  p_order_id uuid,
  p_token uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated integer;
begin
  update public.orders
  set status = 'cancelled'
  where id = p_order_id
    and guest_token = p_token
    and user_id is null
    and status = 'pending';

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

create or replace function public.get_guest_order(
  p_order_id uuid,
  p_token uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_result jsonb;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
    and guest_token = p_token
    and user_id is null;

  if not found then
    return null;
  end if;

  select jsonb_build_object(
    'order', to_jsonb(v_order) - 'guest_token',
    'items', coalesce(
      (
        select jsonb_agg(to_jsonb(oi) order by oi.id)
        from public.order_items oi
        where oi.order_id = v_order.id
      ),
      '[]'::jsonb
    ),
    'tracking', coalesce(
      (
        select jsonb_agg(to_jsonb(t) order by t.created_at)
        from public.order_tracking t
        where t.order_id = v_order.id
      ),
      '[]'::jsonb
    )
  )
  into v_result;

  return v_result;
end;
$$;

-- Contact details for the notification route. Staff may resolve the customer
-- without being able to browse profiles.
create or replace function public.get_order_contact(p_order_id uuid)
returns table (email text, full_name text)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(p.email, o.guest_email) as email,
    coalesce(p.full_name, o.guest_name) as full_name
  from public.orders o
  left join public.profiles p on p.id = o.user_id
  where o.id = p_order_id
    and (
      public.is_operations_staff()
      or (
      )
    );
$$;

-- Average rating per dish. Aggregates only; the view filters hidden reviews.
create or replace view public.food_ratings as
select
  food_id,
  round(avg(rating)::numeric, 2) as average_rating,
  count(*)::integer as review_count
from public.reviews
where is_visible
group by food_id;

drop trigger if exists complaints_touch_updated_at on public.complaints;
create trigger complaints_touch_updated_at
  before update on public.complaints
  for each row execute function public.touch_updated_at();

-- Row level security ---------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.foods enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.complaints enable row level security;
alter table public.order_tracking enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;

-- profiles
drop policy if exists "Profiles are viewable by owner" on public.profiles;
create policy "Profiles are viewable by owner"
  on public.profiles for select
  using (id = auth.uid());

drop policy if exists "Profiles are viewable by managers" on public.profiles;
create policy "Profiles are viewable by managers"
  on public.profiles for select
  using (public.current_user_role() in ('admin', 'manager'));

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (id = auth.uid());

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- categories
drop policy if exists "Categories are public" on public.categories;
create policy "Categories are public"
  on public.categories for select
  using (true);

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- foods
drop policy if exists "Foods are public" on public.foods;
create policy "Foods are public"
  on public.foods for select
  using (true);

drop policy if exists "Admins and managers manage foods" on public.foods;
create policy "Admins and managers manage foods"
  on public.foods for all
  using (public.current_user_role() in ('admin', 'manager'))
  with check (public.current_user_role() in ('admin', 'manager'));

-- orders
drop policy if exists "Customers view their own orders" on public.orders;
create policy "Customers view their own orders"
  on public.orders for select
  using (user_id = auth.uid());

drop policy if exists "Staff view all orders" on public.orders;
drop policy if exists "Operations staff view all orders" on public.orders;
create policy "Operations staff view all orders"
  on public.orders for select
  using (public.is_operations_staff());

drop policy if exists "Riders view assigned orders" on public.orders;
create policy "Riders view assigned orders"
  on public.orders for select

drop policy if exists "Customers create their own orders" on public.orders;
create policy "Customers create their own orders"
  on public.orders for insert
  with check (user_id = auth.uid());

drop policy if exists "Customers cancel their pending orders" on public.orders;
create policy "Customers cancel their pending orders"
  on public.orders for update
  using (user_id = auth.uid() and status = 'pending')
  with check (user_id = auth.uid() and status = 'cancelled');

drop policy if exists "Staff update orders" on public.orders;
drop policy if exists "Operations staff update orders" on public.orders;
create policy "Operations staff update orders"
  on public.orders for update
  using (public.is_operations_staff())
  with check (public.is_operations_staff());

drop policy if exists "Riders update assigned orders" on public.orders;
create policy "Riders update assigned orders"
  on public.orders for update

drop policy if exists "Admins delete orders" on public.orders;
create policy "Admins delete orders"
  on public.orders for delete
  using (public.is_admin());

-- order_items
drop policy if exists "Order items follow the order" on public.order_items;
drop policy if exists "Order items are visible with their order" on public.order_items;
create policy "Order items are visible with their order"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (
          o.user_id = auth.uid()
          or public.current_user_role() in ('admin', 'manager')
        )
    )
  );

drop policy if exists "Customers add items to their own orders" on public.order_items;
create policy "Customers add items to their own orders"
  on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- complaints
drop policy if exists "Customers view their own complaints" on public.complaints;
create policy "Customers view their own complaints"
  on public.complaints for select
  using (user_id = auth.uid());

drop policy if exists "Staff view all complaints" on public.complaints;
drop policy if exists "Managers view all complaints" on public.complaints;
create policy "Managers view all complaints"
  on public.complaints for select
  using (public.current_user_role() in ('admin', 'manager'));

drop policy if exists "Customers create their own complaints" on public.complaints;
create policy "Customers create their own complaints"
  on public.complaints for insert
  with check (user_id = auth.uid());

drop policy if exists "Managers handle complaints" on public.complaints;
create policy "Managers handle complaints"
  on public.complaints for update
  using (public.current_user_role() in ('admin', 'manager'))
  with check (public.current_user_role() in ('admin', 'manager'));

drop policy if exists "Admins delete complaints" on public.complaints;
create policy "Admins delete complaints"
  on public.complaints for delete
  using (public.is_admin());

-- order_tracking
drop policy if exists "Order history is visible with the order" on public.order_tracking;
create policy "Order history is visible with the order"
  on public.order_tracking for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (
          o.user_id = auth.uid()
          or public.is_operations_staff()
        )
    )
  );

-- reviews
drop policy if exists "Visible reviews are public" on public.reviews;
create policy "Visible reviews are public"
  on public.reviews for select
  using (
    is_visible
    or user_id = auth.uid()
    or public.current_user_role() in ('admin', 'manager')
  );

drop policy if exists "Customers review their delivered dishes" on public.reviews;
create policy "Customers review their delivered dishes"
  on public.reviews for insert
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.orders o
      join public.order_items oi on oi.order_id = o.id
      where o.id = order_id
        and o.user_id = auth.uid()
        and o.status = 'delivered'
        and oi.food_id = reviews.food_id
    )
  );

drop policy if exists "Managers moderate reviews" on public.reviews;
create policy "Managers moderate reviews"
  on public.reviews for update
  using (public.current_user_role() in ('admin', 'manager'))
  with check (public.current_user_role() in ('admin', 'manager'));

drop policy if exists "Admins delete reviews" on public.reviews;
create policy "Admins delete reviews"
  on public.reviews for delete
  using (public.is_admin());

-- notifications
drop policy if exists "Managers read notifications" on public.notifications;
create policy "Managers read notifications"
  on public.notifications for select
  using (public.current_user_role() in ('admin', 'manager'));

drop policy if exists "Staff queue notifications" on public.notifications;
create policy "Staff queue notifications"
  on public.notifications for insert
  with check (public.is_staff());

drop policy if exists "Managers update notifications" on public.notifications;
drop policy if exists "Staff update notifications" on public.notifications;
create policy "Staff update notifications"
  on public.notifications for update
  using (public.is_staff())
  with check (public.is_staff());

-- API privileges -------------------------------------------------------------
-- Supabase normally grants these automatically. Doing it explicitly keeps the
-- Data API working even if the project's default privileges are missing.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.categories, public.foods, public.reviews, public.food_ratings to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all privileges on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;

-- Realtime -------------------------------------------------------------------
alter table public.orders replica identity full;
alter table public.complaints replica identity full;
alter table public.order_tracking replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    execute 'alter publication supabase_realtime add table public.orders';
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'complaints'
  ) then
    execute 'alter publication supabase_realtime add table public.complaints';
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'order_tracking'
  ) then
    execute 'alter publication supabase_realtime add table public.order_tracking';
  end if;
end $$;

-- Storage: public menu images -------------------------------------------------
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Menu images are publicly readable" on storage.objects;
create policy "Menu images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'menu-images');

drop policy if exists "Admins and managers upload menu images" on storage.objects;
create policy "Admins and managers upload menu images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'menu-images'
    and public.current_user_role() in ('admin', 'manager')
  );

drop policy if exists "Admins and managers update menu images" on storage.objects;
create policy "Admins and managers update menu images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'menu-images'
    and public.current_user_role() in ('admin', 'manager')
  )
  with check (
    bucket_id = 'menu-images'
    and public.current_user_role() in ('admin', 'manager')
  );

drop policy if exists "Admins and managers delete menu images" on storage.objects;
create policy "Admins and managers delete menu images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'menu-images'
    and public.current_user_role() in ('admin', 'manager')
  );

-- Seed menu ------------------------------------------------------------------
-- Photos live in public/images/menu/ so the menu renders without a storage
-- upload. Run supabase/seed.sql to restore just this data later.
insert into public.categories (id, name, description, image_url, sort_order, is_featured) values
  ('c1000000-0000-4000-8000-000000000001', 'Traditional Ethiopian', 'Slow-cooked stews, injera and spice-forward classics.', '/images/menu/traditional-ethiopian.jpg', 1, true),
  ('c1000000-0000-4000-8000-000000000002', 'Breakfast & Omelettes', 'Eggs, toast and pancakes to start the morning right.', '/images/menu/special-omelette.jpg', 2, true),
  ('c1000000-0000-4000-8000-000000000003', 'Fast Food & Pizza', 'Burgers, sandwiches, pizzas and grilled favourites.', '/images/menu/fast-food.jpg', 3, true),
  ('c1000000-0000-4000-8000-000000000004', 'Juices & Shakes', 'Fresh Ethiopian fruit juices, spris and thick shakes.', '/images/menu/special-juice.jpg', 4, true)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  image_url = excluded.image_url,
  sort_order = excluded.sort_order,
  is_featured = excluded.is_featured;

insert into public.foods (id, category_id, name, description, price, image_url, is_available, is_featured) values
  ('f1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001', 'Kitfo', 'Minced beef with mitmita and niter kibbeh, served rare with injera.', 520, '/images/menu/kitfo.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000002', 'c1000000-0000-4000-8000-000000000001', 'Shiro', 'Silky chickpea stew simmered with garlic and berbere.', 260, '/images/menu/shiro.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000003', 'c1000000-0000-4000-8000-000000000001', 'Shiro Tegabino', 'Shiro served bubbling in a clay pot with injera and greens.', 280, '/images/menu/shiro-tegabino.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000004', 'c1000000-0000-4000-8000-000000000001', 'Tibs Firfir', 'Sautéed beef tibs tossed with torn injera, onions and rosemary.', 380, '/images/menu/tibs-firfir.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000005', 'c1000000-0000-4000-8000-000000000001', 'Quanta Firfir', 'Dried beef with injera, berbere and clarified butter.', 360, '/images/menu/quanta-firfir.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000006', 'c1000000-0000-4000-8000-000000000001', 'Injera with Migib', 'A generous plate of injera with two house stews of the day.', 300, '/images/menu/injera-migib.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000007', 'c1000000-0000-4000-8000-000000000001', 'Chechebsa', 'Shredded flatbread with berbere and spiced butter, served warm.', 220, '/images/menu/chechebsa.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000008', 'c1000000-0000-4000-8000-000000000001', 'Fetira', 'Flaky layered flatbread with egg and honey on the side.', 200, '/images/menu/fetira.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000009', 'c1000000-0000-4000-8000-000000000001', 'Fish Goulash', 'Fresh fish simmered in a rich tomato and pepper sauce.', 420, '/images/menu/fish-goulash.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000010', 'c1000000-0000-4000-8000-000000000001', 'Beef Goulash', 'Tender beef slow-cooked with onions, tomato and spices.', 450, '/images/menu/beef-goulash.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000011', 'c1000000-0000-4000-8000-000000000002', 'Cheese Omelette', 'Three-egg omelette folded with melted cheese and herbs.', 180, '/images/menu/cheese-omelette.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000012', 'c1000000-0000-4000-8000-000000000002', 'Special Omelette', 'Eggs with tomato, onion, pepper and minced meat.', 220, '/images/menu/special-omelette.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000013', 'c1000000-0000-4000-8000-000000000002', 'Scrambled Eggs', 'Soft scrambled eggs with toast and a side salad.', 150, '/images/menu/scrambled-eggs.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000014', 'c1000000-0000-4000-8000-000000000002', 'Egg with Meat', 'Fried eggs over seasoned minced beef, served with bread.', 240, '/images/menu/egg-with-meat.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000015', 'c1000000-0000-4000-8000-000000000002', 'French Toast', 'Thick-cut toast with cinnamon, egg and honey.', 190, '/images/menu/french-toast.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000016', 'c1000000-0000-4000-8000-000000000002', 'Pancakes', 'Fluffy pancakes with butter and a drizzle of honey.', 170, '/images/menu/pancakes.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000017', 'c1000000-0000-4000-8000-000000000003', 'Classic Cheeseburger', 'Beef patty, cheddar, pickles and our house sauce.', 320, '/images/menu/cheeseburger.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000018', 'c1000000-0000-4000-8000-000000000003', 'Ella Special Burger', 'Double patty, cheese, caramelised onion and garlic mayo.', 380, '/images/menu/ella-special-burger.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000019', 'c1000000-0000-4000-8000-000000000003', 'Chicken Burger', 'Grilled chicken breast, lettuce, tomato and mild sauce.', 340, '/images/menu/chicken-burger.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000020', 'c1000000-0000-4000-8000-000000000003', 'Margherita Pizza', 'Tomato, mozzarella and basil on a hand-stretched base.', 420, '/images/menu/margherita-pizza.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000021', 'c1000000-0000-4000-8000-000000000003', 'Chicken Pizza', 'Roast chicken, peppers, mozzarella and tomato.', 480, '/images/menu/chicken-pizza.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000022', 'c1000000-0000-4000-8000-000000000003', 'Vegetable Pizza', 'Seasonal vegetables, olives and mozzarella.', 400, '/images/menu/vegetable-pizza.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000023', 'c1000000-0000-4000-8000-000000000003', 'Calzone', 'Folded pizza stuffed with cheese, beef and peppers.', 450, '/images/menu/calzone.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000024', 'c1000000-0000-4000-8000-000000000003', 'Club Sandwich', 'Triple-decker chicken, egg, lettuce and tomato.', 280, '/images/menu/club-sandwich.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000025', 'c1000000-0000-4000-8000-000000000003', 'Egg Sandwich', 'Fried egg, cheese and fresh salad on toasted bread.', 180, '/images/menu/egg-sandwich.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000026', 'c1000000-0000-4000-8000-000000000003', 'Fish Sandwich', 'Crispy fish fillet, slaw and tartar sauce.', 260, '/images/menu/fish-sandwich.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000027', 'c1000000-0000-4000-8000-000000000003', 'Chicken Fajita', 'Chicken strips with peppers and onions, served with tortillas.', 360, '/images/menu/chicken-fajita.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000028', 'c1000000-0000-4000-8000-000000000003', 'Grilled Chicken Leg', 'Marinated chicken leg with rice and salad.', 300, '/images/menu/grilled-chicken-leg.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000029', 'c1000000-0000-4000-8000-000000000003', 'Grilled Chicken Breast', 'Herb-grilled breast with vegetables and lemon butter.', 340, '/images/menu/grilled-chicken-breast.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000030', 'c1000000-0000-4000-8000-000000000004', 'Avocado Juice', 'Thick, creamy avocado blended with lime and honey.', 120, '/images/menu/avocado-juice.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000031', 'c1000000-0000-4000-8000-000000000004', 'Mango Juice', 'Ripe mango blended fresh, no added sugar.', 110, '/images/menu/mango-juice.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000032', 'c1000000-0000-4000-8000-000000000004', 'Papaya Juice', 'Sweet papaya juice with a squeeze of lime.', 110, '/images/menu/papaya-juice.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000033', 'c1000000-0000-4000-8000-000000000004', 'Special Juice', 'The house layered fruit juice with avocado and mango.', 140, '/images/menu/special-juice.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000034', 'c1000000-0000-4000-8000-000000000004', 'Spris', 'Layered avocado, mango and papaya juice.', 130, '/images/menu/spris-juice.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000035', 'c1000000-0000-4000-8000-000000000004', 'Banana Shake', 'Banana blended with milk and a touch of honey.', 120, '/images/menu/banana-shake.jpg', true, false)
on conflict (id) do update set
  category_id = excluded.category_id,
  name = excluded.name,
  description = excluded.description,
  price = excluded.price,
  image_url = excluded.image_url,
  is_available = excluded.is_available,
  is_featured = excluded.is_featured;

-- ============================================================================
-- Default development accounts (created in SQL)
--
-- One account per role for development/demonstration. Supabase Auth requires a
-- unique email per account, so these use Gmail plus-addressing; all messages
-- still go to Yosefalemayehuasefa@gmail.com.
--
-- Created accounts (sign in after running this script):
--   Admin    : yosefalemayehuasefa+admin@gmail.com    / Admin@123    (/staff)
--   Manager  : yosefalemayehuasefa+manager@gmail.com  / Manager@123  (/staff)
--   Customer : yosefalemayehuasefa+customer@gmail.com / Customer@123 (/login)
--
-- Existing auth users with these emails are reused, and this block RESETS each
-- dev password to the value above on every run. This fixes accounts created by
-- an earlier version of this script with different passwords. Change emails or
-- passwords here before running in a real project. Passwords are hashed with
-- pgcrypto (bcrypt) and stored in Supabase Auth.
-- ============================================================================
do $$
declare
  v_base_local text := 'yosefalemayehuasefa';
  v_domain     text := 'gmail.com';
  v_roles      text[]    := array['admin', 'manager', 'customer'];
  v_passwords  text[]    := array['Admin@123', 'Manager@123', 'Customer@123'];
  v_email      text;
  v_user_id    uuid;
  v_role       public.user_role;
  i            integer;
begin
  for i in 1..array_length(v_roles, 1) loop
    v_email := lower(v_base_local || '+' || v_roles[i] || '@' || v_domain);
    v_role := v_roles[i]::public.user_role;

    -- Reuse existing auth user if this email is already registered.
    select id into v_user_id
    from auth.users
    where lower(email) = v_email
    limit 1;

    if v_user_id is null then
      v_user_id := gen_random_uuid();

      insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token,
        is_sso_user
      )
      values (
        '00000000-0000-0000-0000-000000000000',
        v_user_id,
        'authenticated',
        'authenticated',
        v_email,
        crypt(v_passwords[i], gen_salt('bf')),
        now(),
        jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
        jsonb_build_object('full_name', v_names[i]),
        now(),
        now(),
        '',
        '',
        '',
        '',
        false
      );
    else
      -- Always reset these dev passwords and confirm the email on re-run.
      update auth.users
      set email = v_email,
          encrypted_password = crypt(v_passwords[i], gen_salt('bf')),
          email_confirmed_at = now(),
          raw_app_meta_data = jsonb_build_object(
            'provider', 'email',
            'providers', jsonb_build_array('email')
          ),
          raw_user_meta_data = jsonb_build_object('full_name', v_names[i])
            || coalesce(raw_user_meta_data, '{}'::jsonb),
          confirmation_token = '',
          email_change = '',
          email_change_token_new = '',
          recovery_token = '',
          is_sso_user = false,
          updated_at = now()
      where id = v_user_id;
    end if;

    -- Email identity row required for password sign-in. Keep provider_id as
    -- the email, which is what Supabase Auth uses for email identities.
    if exists (
      select 1 from auth.identities
      where user_id = v_user_id and provider = 'email'
    ) then
      update auth.identities
      set provider_id = v_email,
          identity_data = jsonb_build_object(
            'sub', v_user_id::text,
            'email', v_email,
            'email_verified', true,
            'phone_verified', false
          ),
          updated_at = now()
      where user_id = v_user_id and provider = 'email';
    else
      insert into auth.identities (
        id,
        user_id,
        provider_id,
        identity_data,
        provider,
        last_sign_in_at,
        created_at,
        updated_at
      )
      values (
        gen_random_uuid(),
        v_user_id,
        v_email,
        jsonb_build_object(
          'sub', v_user_id::text,
          'email', v_email,
          'email_verified', true,
          'phone_verified', false
        ),
        'email',
        now(),
        now(),
        now()
      );
    end if;

    -- Keep the profile in sync with the intended development role.
    insert into public.profiles (id, email, full_name, role)
    values (v_user_id, v_email, v_names[i], v_role)
    on conflict (id) do update
      set email = excluded.email,
          full_name = excluded.full_name,
          role = excluded.role,
          updated_at = now();

    raise notice 'Default % account ready: % / %', v_role, v_email, v_passwords[i];
  end loop;
end $$;

-- Manual promotion still works (useful for recovery):
--
--   update public.profiles set role = 'admin'    where email = 'you@example.com';
--   update public.profiles set role = 'manager'  where email = 'manager@example.com';
--   update public.profiles set role = 'manager' where email = 'manager@example.com';
--
-- Orders are paid at the counter (cash/mobile money). No payment provider needed.
-- ============================================================================
