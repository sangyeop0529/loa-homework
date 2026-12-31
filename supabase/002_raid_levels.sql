-- 레이드 난이도 추가. SQL Editor에 붙여 넣고 한 번 실행한다. 기존 데이터는 그대로다.
-- 예) {"belgardin": "hard"}. 값이 없는 레이드는 전투력에 맞춰 자동으로 정한다.
alter table public.characters add column if not exists raid_levels jsonb not null default '{}';

notify pgrst, 'reload schema';

select count(*) as "캐릭터 수" from public.characters where raid_levels is not null;
