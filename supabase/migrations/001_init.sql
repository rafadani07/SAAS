create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table if not exists businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  timezone text not null default 'America/Sao_Paulo',
  plan text not null default 'trial',
  stripe_subscription_id text,
  created_at timestamptz not null default now()
);

create table if not exists users_businesses (
  user_id uuid not null,
  business_id uuid not null references businesses(id) on delete cascade,
  role text not null check (role in ('owner','manager','staff')),
  primary key (user_id, business_id)
);

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name text not null,
  duration_min int not null,
  price_cents int not null,
  active bool not null default true,
  created_at timestamptz not null default now()
);

create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name text not null,
  pin_hash text,
  active bool not null default true,
  created_at timestamptz not null default now()
);

create table if not exists availability (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  staff_id uuid references staff(id) on delete set null,
  weekday int not null,
  start_time time not null,
  end_time time not null
);

create table if not exists blocks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  staff_id uuid references staff(id) on delete set null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  reason text
);

create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name text not null,
  phone_e164 text not null,
  email text,
  created_at timestamptz not null default now(),
  unique (business_id, phone_e164)
);

create table if not exists booking_links (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  token text unique not null,
  preset jsonb not null default '{}'::jsonb,
  type text not null check (type in ('booking','service_qr','timeclock_qr')),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  service_id uuid not null references services(id),
  staff_id uuid references staff(id),
  customer_id uuid not null references customers(id),
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null check (status in ('pending','confirmed','cancelled','completed','no_show')),
  source text not null,
  created_at timestamptz not null default now(),
  exclude using gist (staff_id with =, tstzrange(start_at, end_at, '[)') with &&) where (staff_id is not null and status in ('pending','confirmed'))
);

create table if not exists message_log (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references businesses(id) on delete cascade,
  appointment_id uuid references appointments(id) on delete set null,
  to_phone text,
  direction text not null,
  channel text not null,
  body text not null,
  provider_sid text,
  status text,
  created_at timestamptz not null default now()
);

create table if not exists reminder_flags (
  appointment_id uuid primary key references appointments(id) on delete cascade,
  business_id uuid not null references businesses(id) on delete cascade,
  reminder_24h_sent_at timestamptz,
  reminder_2h_sent_at timestamptz
);

create table if not exists qr_scan_log (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  link_id uuid not null references booking_links(id) on delete cascade,
  kind text not null check (kind in ('booking_link','service_qr','timeclock_qr')),
  user_agent text,
  created_at timestamptz not null default now()
);

create table if not exists timeclock_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  staff_id uuid not null references staff(id) on delete cascade,
  action text not null check (action in ('IN','OUT','BREAK_START','BREAK_END')),
  occurred_at timestamptz not null default now(),
  source text not null check (source in ('QR','APP')),
  meta jsonb not null default '{}'::jsonb
);

alter table businesses enable row level security;
alter table users_businesses enable row level security;
alter table services enable row level security;
alter table staff enable row level security;
alter table availability enable row level security;
alter table blocks enable row level security;
alter table customers enable row level security;
alter table booking_links enable row level security;
alter table appointments enable row level security;
alter table message_log enable row level security;
alter table reminder_flags enable row level security;
alter table qr_scan_log enable row level security;
alter table timeclock_events enable row level security;

create or replace function is_member(bid uuid)
returns boolean as $$
  select exists(
    select 1 from users_businesses ub
    where ub.business_id = bid and ub.user_id = auth.uid()
  );
$$ language sql stable security definer;

create policy "member select businesses" on businesses for select using (is_member(id));
create policy "member update businesses" on businesses for update using (is_member(id));

create policy "member rw users_businesses" on users_businesses for all using (is_member(business_id)) with check (is_member(business_id));

create policy "member rw services" on services for all using (is_member(business_id)) with check (is_member(business_id));
create policy "member rw staff" on staff for all using (is_member(business_id)) with check (is_member(business_id));
create policy "member rw availability" on availability for all using (is_member(business_id)) with check (is_member(business_id));
create policy "member rw blocks" on blocks for all using (is_member(business_id)) with check (is_member(business_id));
create policy "member rw customers" on customers for all using (is_member(business_id)) with check (is_member(business_id));
create policy "member rw booking_links" on booking_links for all using (is_member(business_id)) with check (is_member(business_id));
create policy "member rw appointments" on appointments for all using (is_member(business_id)) with check (is_member(business_id));
create policy "member rw message_log" on message_log for all using (is_member(business_id)) with check (is_member(business_id));
create policy "member rw reminder_flags" on reminder_flags for all using (is_member(business_id)) with check (is_member(business_id));
create policy "member rw qr_scan_log" on qr_scan_log for all using (is_member(business_id)) with check (is_member(business_id));

create policy "owner manager see all events" on timeclock_events
for select using (
  exists (
    select 1 from users_businesses ub
    where ub.business_id = timeclock_events.business_id
      and ub.user_id = auth.uid()
      and ub.role in ('owner','manager')
  )
  or exists (
    select 1 from users_businesses ub
    join staff s on s.business_id = ub.business_id
    where ub.user_id = auth.uid()
      and ub.business_id = timeclock_events.business_id
      and ub.role = 'staff'
      and s.id = timeclock_events.staff_id
  )
);

create policy "member insert events" on timeclock_events for insert with check (is_member(business_id));
