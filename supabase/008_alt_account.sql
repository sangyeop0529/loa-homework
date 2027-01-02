-- 부계정 캐릭터 표시. SQL Editor에 붙여 넣고 한 번 실행한다. 기존 데이터는 그대로다.
-- 골드 캐릭터 수를 본계정과 따로 센다
alter table public.characters add column if not exists alt_account boolean not null default false;

notify pgrst, 'reload schema';

select count(*) as "캐릭터 수" from public.characters;
