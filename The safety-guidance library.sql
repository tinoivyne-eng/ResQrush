-- Problem type chosen by the user (the AI's classification stays in problem_type_id)
alter table requests
  add column if not exists reported_problem_type_id uuid references problem_types(id);

grant insert (reported_problem_type_id) on requests to authenticated;

-- Start the library fresh
delete from safety_guidance;

-- Applies to every request
insert into safety_guidance (problem_type_id, kind, title, instructions, sort_order, is_active)
values
(null, 'general', 'First, stay safe',
$$If anyone is hurt or in danger, move to a safe place and contact your local emergency services.
Do not enter deep or fast-moving water.
Wet floors are slippery. Walk carefully and keep children and pets away from the area.
This is general safety information. It does not diagnose the problem and does not replace a qualified plumber.$$,
0, true),

(null, 'electrical_hazard', 'Water near electricity',
$$Keep away from the water and from anything electrical that is in or near it.
Do not touch sockets, switches, plugs, extension cords, appliances, or the distribution board while standing in or near water.
Only switch off the power if the switch or board is in a dry place and you can reach it without touching water or standing on a wet floor.
If you cannot switch the power off safely, stay away and contact a qualified electrician or your electricity supplier.
Do not use any electrical item that has been wet until a qualified person has checked it.$$,
1, true);

-- Burst pipe
insert into safety_guidance (problem_type_id, kind, title, instructions, sort_order, is_active)
select id, 'general', 'Burst pipe: what to do now',
$$Turn off the main water supply if you know where it is and can reach it safely.
If the water may be hot, keep clear to avoid scalds.
After the water is off, you can open a cold tap to let the remaining water drain.
Move valuables, electronics, and furniture out of the water's path, but only if it is safe to do so.
Use buckets, towels, or a mop to limit the spread. Do not use electrical appliances in the wet area.
Take photos of the damage for your landlord, property manager, or insurer.
Do not try to repair or cut the pipe yourself. Wait for a qualified plumber.$$,
10, true
from problem_types where slug = 'burst-pipe';

-- Leaking pipe
insert into safety_guidance (problem_type_id, kind, title, instructions, sort_order, is_active)
select id, 'general', 'Leaking pipe: what to do now',
$$Find where the water is coming from, if you can see it safely.
Place a bucket or container under the leak and put towels around it.
If the leak is steady or getting worse, close the small valve on that fixture, or turn off the main water supply.
If a ceiling is bulging, sagging, or dripping heavily, stay out from under it.
Keep electrical items away from the wet area.
Note when the leak started and take photos.
Do not try to repair or heat the pipe yourself. Wait for a qualified plumber.$$,
10, true
from problem_types where slug = 'leaking-pipe';

-- Blocked drain
insert into safety_guidance (problem_type_id, kind, title, instructions, sort_order, is_active)
select id, 'general', 'Blocked drain: what to do now',
$$Stop using the blocked toilet, sink, or shower. Do not flush or run more water into it.
If dirty water is coming up, avoid touching it and keep children and pets away.
Wash your hands with soap and clean water after any contact.
If sewage may have reached drinking water or food areas, do not use them until they have been cleaned.
Do not pour strong chemical drain cleaners or mix cleaning products. The fumes can be harmful.
Open a window if there is a strong smell.
Wait for a qualified plumber to clear the blockage.$$,
10, true
from problem_types where slug = 'blocked-drain';

-- Other / unclear
insert into safety_guidance (problem_type_id, kind, title, instructions, sort_order, is_active)
select id, 'general', 'If you are not sure what is wrong',
$$If water is escaping and spreading, turn off the main water supply if you can reach it safely.
Keep away from electrical equipment that is near water.
Move valuables out of the way if it is safe to do so.
Take photos and note when the problem started.
Describe the problem to a plumber as clearly as you can. While water is spreading, treat it as urgent.$$,
10, true
from problem_types where slug = 'other-unclear';