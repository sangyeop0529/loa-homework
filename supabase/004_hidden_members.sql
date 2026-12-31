-- 사람 숨기기. SQL Editor에 붙여 넣고 한 번 실행한다. 기존 데이터는 그대로다.
-- 내 화면에서 숨긴 멤버의 id 목록 (모든 방에 적용)
alter table public.members add column if not exists hidden_members uuid[] not null default '{}';

notify pgrst, 'reload schema';

select count(*) as "멤버 수" from public.members where hidden_members is not null;
