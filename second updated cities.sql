-- Extend areas to hold cities/towns across Zimbabwe
alter table areas drop constraint areas_name_key;
alter table areas add column province text;
alter table areas add column kind text not null default 'suburb'
  check (kind in ('city','town','suburb'));
alter table areas add constraint areas_name_city_key unique (name, city);

update areas set province = 'Harare' where name = 'Dzivarasekwa';

-- Seed cities and towns
insert into areas (name, city, province, kind) values
('Harare','Harare','Harare','city'),
('Bulawayo','Bulawayo','Bulawayo','city'),
('Chitungwiza','Chitungwiza','Harare','city'),
('Epworth','Epworth','Harare','town'),
('Mutare','Mutare','Manicaland','city'),
('Rusape','Rusape','Manicaland','town'),
('Chipinge','Chipinge','Manicaland','town'),
('Gweru','Gweru','Midlands','city'),
('Kwekwe','Kwekwe','Midlands','city'),
('Redcliff','Redcliff','Midlands','town'),
('Shurugwi','Shurugwi','Midlands','town'),
('Zvishavane','Zvishavane','Midlands','town'),
('Gokwe','Gokwe','Midlands','town'),
('Kadoma','Kadoma','Mashonaland West','city'),
('Chinhoyi','Chinhoyi','Mashonaland West','city'),
('Chegutu','Chegutu','Mashonaland West','town'),
('Karoi','Karoi','Mashonaland West','town'),
('Kariba','Kariba','Mashonaland West','town'),
('Norton','Norton','Mashonaland West','town'),
('Marondera','Marondera','Mashonaland East','town'),
('Ruwa','Ruwa','Mashonaland East','town'),
('Bindura','Bindura','Mashonaland Central','town'),
('Mvurwi','Mvurwi','Mashonaland Central','town'),
('Masvingo','Masvingo','Masvingo','city'),
('Chiredzi','Chiredzi','Masvingo','town'),
('Hwange','Hwange','Matabeleland North','town'),
('Victoria Falls','Victoria Falls','Matabeleland North','town'),
('Lupane','Lupane','Matabeleland North','town'),
('Gwanda','Gwanda','Matabeleland South','town'),
('Beitbridge','Beitbridge','Matabeleland South','town'),
('Plumtree','Plumtree','Matabeleland South','town')
on conflict (name, city) do nothing;

-- Google Maps fields on requests
alter table requests
  add column latitude double precision,
  add column longitude double precision,
  add column place_id text,
  add column formatted_address text;

-- Plumber base location and service radius
alter table plumbers
  add column latitude double precision,
  add column longitude double precision,
  add column service_radius_km int not null default 10;

-- Find approved, available plumbers near a point (Haversine distance)
create or replace function nearby_plumbers(user_lat double precision, user_lng double precision, max_km int default 25)
returns table (
  id uuid, business_name text, phone text, whatsapp text,
  availability_status text, distance_km double precision
)
language sql stable as $$
  select p.id, p.business_name, p.phone, p.whatsapp, p.availability_status,
    6371 * 2 * asin(sqrt(
      power(sin(radians(p.latitude - user_lat) / 2), 2) +
      cos(radians(user_lat)) * cos(radians(p.latitude)) *
      power(sin(radians(p.longitude - user_lng) / 2), 2)
    )) as distance_km
  from plumbers p
  where p.verification_status = 'approved'
    and p.latitude is not null and p.longitude is not null
  order by distance_km
  limit 20;
$$;