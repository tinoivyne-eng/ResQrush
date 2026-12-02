-- 1. Service categories
create table service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  is_active boolean not null default true
);

-- 2. Areas
create table areas (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  city text not null default 'Harare'
);

-- 3. Profiles (linked to Supabase Auth users)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'user' check (role in ('user','plumber','admin')),
  created_at timestamptz not null default now()
);

-- 4. Plumbers
create table plumbers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references profiles(id) on delete cascade,
  category_id uuid not null references service_categories(id),
  business_name text,
  bio text,
  phone text not null,
  whatsapp text,
  availability_status text not null default 'unavailable'
    check (availability_status in ('available','busy','unavailable')),
  verification_status text not null default 'pending'
    check (verification_status in ('pending','approved','rejected')),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- 5. Verification record (admin-only)
create table plumber_verifications (
  id uuid primary key default gen_random_uuid(),
  plumber_id uuid not null unique references plumbers(id) on delete cascade,
  identity_checked boolean not null default false,
  contact_checked boolean not null default false,
  service_area_checked boolean not null default false,
  experience_evidence text,
  qualification_confirmed boolean not null default false,
  references_checked boolean not null default false,
  admin_notes text,
  reviewed_at timestamptz
);

-- 6. Plumber service areas
create table plumber_areas (
  plumber_id uuid references plumbers(id) on delete cascade,
  area_id uuid references areas(id) on delete cascade,
  primary key (plumber_id, area_id)
);

-- 7. Problem types (the AI chooses only from these)
create table problem_types (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references service_categories(id),
  name text not null,
  slug text not null unique,
  description text
);

-- 8. Safety guidance library
create table safety_guidance (
  id uuid primary key default gen_random_uuid(),
  problem_type_id uuid references problem_types(id) on delete cascade,
  kind text not null default 'general'
    check (kind in ('general','electrical_hazard')),
  title text not null,
  instructions text not null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  reviewed_by text,
  reviewed_at timestamptz
);

-- 9. Requests
create table requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  category_id uuid not null references service_categories(id),
  problem_type_id uuid references problem_types(id),
  description text not null,
  area_id uuid not null references areas(id),
  address_details text,
  status text not null default 'submitted'
    check (status in ('submitted','contacted','in_progress','completed','cancelled')),
  ai_used boolean not null default false,
  ai_raw_result jsonb,
  electrical_hazard_flag boolean not null default false,
  assigned_plumber_id uuid references plumbers(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Starter data
insert into service_categories (name, slug) values ('Plumbing', 'plumbing');

insert into areas (name) values ('Dzivarasekwa');

insert into problem_types (category_id, name, slug, description)
select id, 'Burst pipe', 'burst-pipe', 'Pipe has broken and water is escaping heavily' from service_categories where slug = 'plumbing';
insert into problem_types (category_id, name, slug, description)
select id, 'Leaking pipe', 'leaking-pipe', 'Slow or minor water leak from a pipe or fitting' from service_categories where slug = 'plumbing';
insert into problem_types (category_id, name, slug, description)
select id, 'Blocked drain', 'blocked-drain', 'Drain, toilet, or sink that will not clear' from service_categories where slug = 'plumbing';
insert into problem_types (category_id, name, slug, description)
select id, 'Other / unclear', 'other-unclear', 'Description does not clearly match a supported problem' from service_categories where slug = 'plumbing';