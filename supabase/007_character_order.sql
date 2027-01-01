-- 내 캐릭터 순서. SQL Editor에 붙여 넣고 한 번 실행한다. 기존 데이터는 그대로다.
-- 직접 정한 캐릭터 id 순서. 비어 있으면 전투력 높은 순
alter table public.members add column if not exists character_order uuid[] not null default '{}';

notify pgrst, 'reload schema';

select count(*) as "멤버 수" from public.members where character_order is not null;
