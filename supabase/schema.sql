-- 로아 숙제방 DB. Supabase SQL Editor에 전체를 붙여 넣고 한 번 실행한다. (다시 실행해도 데이터는 그대로다)

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  theme text, -- 방 꾸미기(src/data/themes.ts의 id). 비어 있으면 기본 모습
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  nickname text not null unique,
  pin_hash text, -- 비어 있으면 다음 로그인 때 입력한 PIN으로 새로 정해진다
  roster_tasks text[] not null default '{}',
  hidden_members uuid[] not null default '{}', -- 내 화면에서 숨긴 멤버
  character_order uuid[] not null default '{}', -- 직접 정한 캐릭터 순서. 비어 있으면 전투력순
  failed_pins int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

-- 한 사람이 여러 방에 들어갈 수 있다.
create table if not exists public.room_members (
  room_id uuid not null references public.rooms on delete cascade,
  member_id uuid not null references public.members on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, member_id)
);
create index if not exists room_members_member_id on public.room_members (member_id);

create table if not exists public.sessions (
  token_hash text primary key,
  member_id uuid not null references public.members on delete cascade,
  expires_at timestamptz not null
);
create index if not exists sessions_member_id on public.sessions (member_id);

create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members on delete cascade,
  name text not null,
  job text not null default '',
  item_level numeric,
  combat_power numeric not null default 0,
  raids text[] not null default '{}',
  raid_levels jsonb not null default '{}',
  solo_raids text[] not null default '{}', -- 동료 모드로 갈 레이드. 없으면 파티
  bound_gold boolean not null default false, -- true면 골드 캐릭터가 아니라 귀속 골드만 받는다
  alt_account boolean not null default false, -- 부계정 캐릭터. 골드 캐릭터 수를 본계정과 따로 센다
  tasks text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (member_id, name)
);

-- owner_id는 캐릭터 id, 원정대 공통 숙제는 멤버 id. period가 지금 기간과 다르면 안 한 것으로 본다.
create table if not exists public.checks (
  owner_id uuid not null,
  task_id text not null,
  member_id uuid not null references public.members on delete cascade,
  period text not null,
  primary key (owner_id, task_id)
);
create index if not exists checks_member_id on public.checks (member_id);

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

-- 브라우저에서 직접 접근은 모두 막고 서버(service_role)만 허용한다.
alter table public.rooms enable row level security;
alter table public.members enable row level security;
alter table public.room_members enable row level security;
alter table public.sessions enable row level security;
alter table public.characters enable row level security;
alter table public.checks enable row level security;

revoke all on public.rooms, public.members, public.room_members, public.sessions, public.characters, public.checks from anon, authenticated;
grant select, insert, update, delete on public.rooms, public.members, public.room_members, public.sessions, public.characters, public.checks to service_role;
revoke execute on function public.try_pin(uuid) from public, anon, authenticated;
grant execute on function public.try_pin(uuid) to service_role;

-- 방 만들기. 아래 결과에 나오는 invite_code가 초대 코드다.
insert into public.rooms (name, theme, created_at)
select name, theme, now() + delay
from (values ('지인방', 'friends', interval '0'), ('스트리머방', 'stream', interval '1 second'), ('길드방', 'guild', interval '2 seconds')) as new_rooms (name, theme, delay)
where not exists (select 1 from public.rooms);

select name, invite_code from public.rooms order by created_at;
