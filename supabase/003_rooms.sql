-- 한 사람이 여러 방에 들어갈 수 있게 바꾼다. SQL Editor에 붙여 넣고 한 번 실행한다.
-- 기존 캐릭터와 체크는 그대로이고, 실행해도 배포된 이전 버전이 멈추지 않는다.

create table if not exists public.room_members (
  room_id uuid not null references public.rooms on delete cascade,
  member_id uuid not null references public.members on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, member_id)
);
create index if not exists room_members_member_id on public.room_members (member_id);
alter table public.room_members enable row level security;
revoke all on public.room_members from anon, authenticated;
grant select, insert, update, delete on public.room_members to service_role;

-- 지금 있는 사람을 방에 연결한다. (다시 실행해도 이미 나간 사람을 되돌리지 않는다)
insert into public.room_members (room_id, member_id, joined_at)
select room_id, id, created_at from public.members
where room_id is not null and not exists (select 1 from public.room_members);

-- 닉네임은 이제 전체에서 하나만 쓴다.
alter table public.members alter column room_id drop not null;
create unique index if not exists members_nickname on public.members (nickname);

-- PIN 5번 연속 실패 시 10분, 그 뒤로는 틀릴 때마다 1시간 잠금.
create or replace function public.try_pin(target uuid) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.members
  set failed_pins = failed_pins + 1,
      locked_until = case
        when failed_pins >= 5 then now() + interval '1 hour'
        when failed_pins = 4 then now() + interval '10 minutes'
      end
  where id = target and (locked_until is null or locked_until <= now());
  return found;
end $$;

-- 방 3개
update public.rooms set name = '지인방' where name = '우리 숙제방';
insert into public.rooms (name, created_at)
select name, now() + delay
from (values ('스트리머방', interval '0 seconds'), ('길드방', interval '1 second')) as new_rooms (name, delay)
where not exists (select 1 from public.rooms where rooms.name = new_rooms.name);

notify pgrst, 'reload schema';

select name as "방", invite_code as "초대 코드",
  (select count(*) from public.room_members where room_id = rooms.id) as "인원"
from public.rooms order by created_at;
