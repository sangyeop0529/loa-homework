-- 방 꾸미기. SQL Editor에 붙여 넣고 한 번 실행한다. 기존 데이터는 그대로다.
alter table public.rooms add column if not exists theme text;

update public.rooms set theme = 'friends' where name = '지인방' and theme is null;
update public.rooms set theme = 'stream' where name in ('치지직블리퀸', '스트리머방') and theme is null;
update public.rooms set theme = 'guild' where name = '길드방' and theme is null;

notify pgrst, 'reload schema';

select name as "방", theme as "꾸미기" from public.rooms order by created_at;
