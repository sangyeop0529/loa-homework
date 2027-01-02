export type Reset = 'daily' | 'weekly'
export type RaidId = 'belgardin' | 'serka' | 'cathedral'
export type LevelId = 'normal' | 'hard' | 'master' | 'nightmare'

export interface Task {
  id: string
  name: string
  /** PC 표 머리글에 쓰는 짧은 이름 */
  short: string
  reset: Reset
  /** 레이드일 때 갈 난이도 */
  level?: LevelId
  /** 새로 만들 때 켜 둘 숙제 */
  defaultOn?: boolean
}

export interface Raid extends Task {
  id: RaidId
  /** 쉬운 난이도부터 */
  levels: { id: LevelId; minPower: number; gold: { total: number; tradable: number } }[]
}

export interface Character {
  id: string
  name: string
  job: string
  /** 직접 추가한 캐릭터는 null */
  itemLevel: number | null
  combatPower: number
  /** 이번 주에 가기로 고른 레이드 (최대 2개) */
  raids: RaidId[]
  /** 직접 고른 난이도. 없는 레이드는 전투력에 맞춰 자동으로 정한다 */
  raidLevels: Partial<Record<RaidId, LevelId>>
  /** 동료 모드로 갈 레이드. 없으면 파티 */
  soloRaids: RaidId[]
  /** 켜 둔 숙제 */
  tasks: string[]
}

export interface Member {
  id: string
  nickname: string
  rosterTasks: string[]
  characters: Character[]
}

export interface Room {
  id: string
  name: string
  inviteCode: string
  /** 방 꾸미기(data/themes.ts). 없으면 기본 모습 */
  theme: string | null
}

/** GET /api/state 응답 */
export interface RoomState {
  me: Member
  /** 내가 들어가 있는 방 */
  rooms: Room[]
  /** members가 속한 방. 들어간 방이 없으면 null */
  roomId: string | null
  members: Member[]
  /** 내 화면에서 숨긴 멤버의 id. 상대에게는 알리지 않는다 */
  hiddenIds: string[]
  /** 내 캐릭터 순서를 직접 정했는지. 아니면 전투력순 */
  customOrder: boolean
  /** 내 캐릭터 중 골드 캐릭터로 지정하지 않은 것. 나에게만 보낸다 */
  boundIds: string[]
  /** 내 캐릭터 중 부계정 캐릭터. 나에게만 보낸다 */
  altIds: string[]
  /** 나와 members가 이번 기간에 완료한 숙제의 키 (checkKey) */
  checks: string[]
}

/** POST /api/roster 응답의 한 줄 */
export interface RosterCharacter {
  name: string
  server: string
  job: string
  itemLevel: number
}

/** PATCH /api/roster 응답. 모두 캐릭터명 목록이다. */
export interface ImportResult {
  saved: string[]
  notFound: string[]
  /** 저장했지만 API가 전투력을 주지 않은 캐릭터 */
  noPower: string[]
}

/** 완료한 숙제의 키 모음. 키는 lib/progress.ts의 checkKey로 만든다. */
export type Checks = ReadonlySet<string>

/** 로스트아크 공지사항 */
export interface Notice {
  title: string
  date: string
  link: string
  type: string
}
