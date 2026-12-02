drop function if exists public.nearby_plumbers(double precision, double precision, int);

create or replace function public.list_approved_plumbers(
  p_lat double precision default null,
  p_lng double precision default null,
  p_area_id uuid default null
)
returns table (
  id uuid,
  business_name text,
  bio text,
  phone text,
  whatsapp text,
  availability_status text,
  service_radius_km int,
  distance_km double precision,
  serves_area boolean,
  identity_checked boolean,
  contact_checked boolean,
  service_area_checked boolean,
  qualification_confirmed boolean,
  references_checked boolean
)
language sql security definer set search_path = public stable as $$
  select * from (
    select
      p.id, p.business_name, p.bio, p.phone, p.whatsapp,
      p.availability_status, p.service_radius_km,
      case when p_lat is not null and p_lng is not null
                and p.latitude is not null and p.longitude is not null then
        6371 * 2 * asin(sqrt(least(1,
          power(sin(radians(p.latitude - p_lat) / 2), 2) +
          cos(radians(p_lat)) * cos(radians(p.latitude)) *
          power(sin(radians(p.longitude - p_lng) / 2), 2))))
      end as distance_km,
      (p_area_id is not null and exists (
        select 1 from plumber_areas pa
        where pa.plumber_id = p.id and pa.area_id = p_area_id)) as serves_area,
      coalesce(v.identity_checked, false) as identity_checked,
      coalesce(v.contact_checked, false) as contact_checked,
      coalesce(v.service_area_checked, false) as service_area_checked,
      coalesce(v.qualification_confirmed, false) as qualification_confirmed,
      coalesce(v.references_checked, false) as references_checked
    from plumbers p
    left join plumber_verifications v on v.plumber_id = p.id
    where p.verification_status = 'approved'
      and auth.uid() is not null
  ) t
  where t.serves_area
     or (t.distance_km is not null and t.distance_km <= t.service_radius_km)
  order by (t.availability_status = 'available') desc,
           t.serves_area desc,
           t.distance_km nulls last
  limit 30;
$$;

revoke execute on function public.list_approved_plumbers(double precision, double precision, uuid) from public;
grant execute on function public.list_approved_plumbers(double precision, double precision, uuid) to authenticated;