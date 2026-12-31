-- 동료/파티 선택과 골드 캐릭터 지정. SQL Editor에 붙여 넣고 한 번 실행한다. 기존 데이터는 그대로다.
alter table public.characters
  add column if not exists solo_raids text[] not null default '{}', -- 동료 모드로 갈 레이드. 없으면 파티
  add column if not exists bound_gold boolean not null default false; -- true면 골드 캐릭터가 아니라 귀속 골드만 받는다

-- 골드 캐릭터는 6개까지다. 7개 이상 등록한 사람은 전투력 높은 6개를 골드 캐릭터로 둔다.
update public.characters set bound_gold = true
where id in (
  select id from (
    select id, row_number() over (partition by member_id order by combat_power desc, created_at) as rank
    from public.characters
  ) ranked
  where rank > 6
)
and not exists (select 1 from public.characters where bound_gold);

notify pgrst, 'reload schema';

select count(*) as "캐릭터 수" from public.characters where solo_raids is not null;
