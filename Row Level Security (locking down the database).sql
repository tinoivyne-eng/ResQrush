-- ============ Helpers ============
create or replace function public.is_admin()
returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger requests_updated_at
before update on requests
for each row execute function public.set_updated_at();

-- Auto-create a profile whenever someone signs up (role is always 'user')
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone');
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Admin-only approval of plumbers
create or replace function public.admin_set_plumber_status(p_plumber_id uuid, p_status text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  if p_status not in ('pending','approved','rejected') then
    raise exception 'Invalid status';
  end if;

  update plumbers
  set verification_status = p_status,
      verified_at = case when p_status = 'approved' then now() else null end
  where id = p_plumber_id;

  if p_status = 'approved' then
    update profiles set role = 'plumber'
    where id = (select profile_id from plumbers where id = p_plumber_id)
      and role = 'user';
  end if;
end $$;

revoke execute on function public.admin_set_plumber_status(uuid, text) from public;
grant execute on function public.admin_set_plumber_status(uuid, text) to authenticated;

-- ============ Turn on RLS ============
alter table service_categories     enable row level security;
alter table areas                  enable row level security;
alter table profiles               enable row level security;
alter table plumbers               enable row level security;
alter table plumber_verifications  enable row level security;
alter table plumber_areas          enable row level security;
alter table problem_types          enable row level security;
alter table safety_guidance        enable row level security;
alter table requests               enable row level security;

-- ============ Table-level permissions (start from nothing) ============
revoke all on all tables in schema public from anon, authenticated;

-- Reference data: anyone reads, only admin writes (policies enforce admin)
grant select on service_categories, areas, problem_types, safety_guidance to anon, authenticated;
grant insert, update, delete on service_categories, areas, problem_types, safety_guidance to authenticated;

-- Profiles: users can edit only name and phone (never role)
grant select on profiles to authenticated;
grant update (full_name, phone) on profiles to authenticated;

-- Plumbers: can never touch verification columns directly
grant select, delete on plumbers to authenticated;
grant insert (profile_id, category_id, business_name, bio, phone, whatsapp,
              availability_status, latitude, longitude, service_radius_km)
  on plumbers to authenticated;
grant update (business_name, bio, phone, whatsapp, availability_status,
              latitude, longitude, service_radius_km)
  on plumbers to authenticated;

-- Verification records and plumber areas
grant select, insert, update, delete on plumber_verifications to authenticated;
grant select, insert, delete on plumber_areas to authenticated;

-- Requests: users set only the core fields; AI fields come from the server
grant select on requests to authenticated;
grant insert (user_id, category_id, description, area_id, address_details,
              latitude, longitude, place_id, formatted_address)
  on requests to authenticated;
grant update (status, assigned_plumber_id) on requests to authenticated;

-- ============ Policies ============

-- Reference data
create policy "read categories" on service_categories for select using (true);
create policy "admin manages categories" on service_categories for all
  using (is_admin()) with check (is_admin());

create policy "read areas" on areas for select using (true);
create policy "admin manages areas" on areas for all
  using (is_admin()) with check (is_admin());

create policy "read problem types" on problem_types for select using (true);
create policy "admin manages problem types" on problem_types for all
  using (is_admin()) with check (is_admin());

create policy "read active safety guidance" on safety_guidance for select
  using (is_active or is_admin());
create policy "admin manages safety guidance" on safety_guidance for all
  using (is_admin()) with check (is_admin());

-- Profiles
create policy "read own profile" on profiles for select
  using (id = auth.uid() or is_admin());
create policy "update own profile" on profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- Plumbers
create policy "see approved plumbers or own" on plumbers for select
  using (verification_status = 'approved' or profile_id = auth.uid() or is_admin());
create policy "create own plumber profile" on plumbers for insert
  with check (profile_id = auth.uid());
create policy "update own plumber profile" on plumbers for update
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "admin manages plumbers" on plumbers for all
  using (is_admin()) with check (is_admin());

-- Verification records: admin only
create policy "admin only verifications" on plumber_verifications for all
  using (is_admin()) with check (is_admin());

-- Plumber service areas
create policy "read plumber areas" on plumber_areas for select
  using (
    exists (select 1 from plumbers p where p.id = plumber_id
            and (p.verification_status = 'approved' or p.profile_id = auth.uid()))
    or is_admin()
  );
create policy "plumber adds own areas" on plumber_areas for insert
  with check (exists (select 1 from plumbers p where p.id = plumber_id and p.profile_id = auth.uid()));
create policy "plumber removes own areas" on plumber_areas for delete
  using (exists (select 1 from plumbers p where p.id = plumber_id and p.profile_id = auth.uid()));
create policy "admin manages plumber areas" on plumber_areas for all
  using (is_admin()) with check (is_admin());

-- Requests
create policy "see own, assigned, or all if admin" on requests for select
  using (
    user_id = auth.uid()
    or is_admin()
    or assigned_plumber_id in (select id from plumbers where profile_id = auth.uid())
  );
create policy "create own request" on requests for insert
  with check (user_id = auth.uid());
create policy "user updates own request" on requests for update
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and status in ('submitted','contacted','cancelled')
    and (assigned_plumber_id is null or exists (
      select 1 from plumbers p
      where p.id = assigned_plumber_id and p.verification_status = 'approved'))
  );
create policy "plumber updates assigned request" on requests for update
  using (assigned_plumber_id in (select id from plumbers where profile_id = auth.uid()))
  with check (
    assigned_plumber_id in (select id from plumbers where profile_id = auth.uid())
    and status in ('contacted','in_progress','completed')
  );
create policy "admin manages requests" on requests for all
  using (is_admin()) with check (is_admin());