# 로아 숙제방

지인들과 로스트아크 숙제 진행 상황을 함께 보는 사이트 (React 19 + TypeScript + Vite)

```bash
npm install
cp .env.example .env.local   # 값 채우기
npm run dev
```

Node.js 20.19 이상이 필요하다. DB는 Supabase SQL Editor에서 `supabase/schema.sql`을 한 번 실행해 만든다. (이미 만든 DB는 `002_`~`006_` 파일 중 아직 실행하지 않은 것을 순서대로 실행)

- `src/data/tasks.ts`: 숙제·레이드 목록, 난이도별 최소 전투력과 골드 (패치 때 수정)
- `src/data/themes.ts`: 방 꾸미기 색과 그림 (그림 파일은 `public/rooms/`)
- `src/lib/gold.ts`: 주간 골드 계산
- `src/lib/period.ts`: 일일·주간 초기화 기준 계산 (한국 시간 06시)
- `api/notices.ts`: 일정 화면의 로스트아크 공지사항 (로아 API, 10분 캐시)
- `src/lib/appearance.ts`: 어둡게·밝게 전환 (색은 `src/App.css` 맨 위)
- `src/lib/schedule.ts`: 모험 섬·월드 보스 시간과 섬 순서 (로아 API에 일정이 없어 직접 계산. 패치로 바뀌면 수정)
- `src/lib/progress.ts`: 진행률, 안 간 캐릭터 계산
- `src/lib/useRoom.ts`: 방 상태, 15초 갱신, 체크 저장
- `api/`: 서버 함수. DB 비밀 키는 여기서만 쓴다
- `public/`: 앱 아이콘과 설치 정보(`manifest.webmanifest`)
- `dev-api.ts`: `npm run dev`에서 `api/`를 실행하는 플러그인
- `api/_lib/lostark.ts`: 로스트아크 Open API 호출 (분당 100회 제한)

## 방 관리

계정(닉네임 + PIN)은 하나이고, 초대 코드로 여러 방에 들어간다. SQL Editor에서 실행한다.

```sql
-- 새 방 만들기
insert into public.rooms (name, theme) values ('방 이름', 'red') returning name, invite_code;

-- 초대 코드 바꾸기
update public.rooms set invite_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
where name = '방 이름' returning invite_code;

-- 방 꾸미기 바꾸기 (friends, stream, guild, red, melon, frog, party. 없애려면 null)
update public.rooms set theme = 'guild' where name = '방 이름';

-- 방에서 내보내기 (다시 못 들어오게 하려면 초대 코드도 바꾼다)
delete from public.room_members
where room_id = (select id from public.rooms where name = '방 이름')
  and member_id = (select id from public.members where nickname = '닉네임');
```

## PIN을 잊은 사람이 있을 때

SQL Editor에서 실행하면 그 사람이 다음에 입력하는 PIN으로 새로 정해진다.

```sql
update public.members set pin_hash = null, failed_pins = 0, locked_until = null where nickname = '닉네임';
```

## 진행 단계

- [x] 1. 화면 구현
- [x] 2. 체크 저장과 매일·수요일 06시 초기화
- [x] 3. Supabase 연결, 방 입장·PIN·설정 화면
- [x] 4. 로아 API로 캐릭터 불러오기
- [ ] 5. Vercel 배포
