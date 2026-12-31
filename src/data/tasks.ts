import type { LevelId, Raid, Task } from '../types'

// 패치로 숙제가 바뀌면 이 파일만 고치면 된다. id는 DB에 저장되므로 이미 쓰는 것은 바꾸지 않는다.
export const LEVEL_NAMES: Record<LevelId, string> = {
  normal: '노말',
  hard: '하드',
  master: '마스터',
  nightmare: '나이트메어',
}
/** 동료 모드로만 갈 수 있는 난이도 */
export const SOLO_LEVEL: LevelId = 'normal'
/** 파티로만 갈 수 있는 난이도 */
export const PARTY_LEVEL: LevelId = 'nightmare'

/**
 * 2026-12-30 업데이트 기준. minPower는 최소 전투력.
 * gold는 1·2관문 합계이고 tradable은 파티로 갔을 때 거래 가능한 골드. 더보기 비용은 빼지 않았다.
 */
export const RAIDS: Raid[] = [
  {
    id: 'belgardin',
    name: '벨가르딘',
    short: '벨가르딘',
    reset: 'weekly',
    levels: [
      { id: 'normal', minPower: 2000, gold: { total: 40000, tradable: 0 } },
      { id: 'hard', minPower: 3400, gold: { total: 50000, tradable: 25000 } },
      { id: 'master', minPower: 5700, gold: { total: 62000, tradable: 46500 } },
      { id: 'nightmare', minPower: 8800, gold: { total: 75000, tradable: 75000 } },
    ],
  },
  {
    id: 'serka',
    name: '세르카',
    short: '세르카',
    reset: 'weekly',
    levels: [
      { id: 'normal', minPower: 1250, gold: { total: 30000, tradable: 0 } },
      { id: 'hard', minPower: 2650, gold: { total: 42000, tradable: 10500 } },
      { id: 'master', minPower: 4400, gold: { total: 50000, tradable: 25000 } },
      { id: 'nightmare', minPower: 6900, gold: { total: 64000, tradable: 48000 } },
    ],
  },
  {
    id: 'cathedral',
    name: '지평의 성당',
    short: '성당',
    reset: 'weekly',
    levels: [
      { id: 'normal', minPower: 1000, gold: { total: 30000, tradable: 0 } },
      { id: 'hard', minPower: 2350, gold: { total: 40000, tradable: 0 } },
      { id: 'master', minPower: 3900, gold: { total: 50000, tradable: 0 } },
    ],
  },
]
export const MAX_RAIDS = 2
/** 한 사람이 등록할 수 있는 캐릭터 수 */
export const MAX_CHARACTERS = 20
/** 거래 가능한 골드를 받도록 지정할 수 있는 캐릭터 수 */
export const MAX_GOLD_CHARACTERS = 6

/** 레이드를 뺀 캐릭터별 숙제 */
export const CHARACTER_TASKS: Task[] = [
  { id: 'quest', name: '모험가 의뢰 5회', short: '의뢰', reset: 'daily', defaultOn: true },
  { id: 'guardian', name: '가디언 프론티어', short: '가디언', reset: 'weekly', defaultOn: true },
  { id: 'paradise', name: '낙원 천상 · 증명', short: '낙원', reset: 'weekly', defaultOn: true },
  { id: 'compass', name: '황금 나침반 보상', short: '나침반', reset: 'weekly' },
]

/** 원정대 공통 숙제 */
export const ROSTER_TASKS: Task[] = [
  { id: 'guild', name: '길드 출석', short: '길드', reset: 'daily', defaultOn: true },
  { id: 'island', name: '모험 섬', short: '모험 섬', reset: 'daily', defaultOn: true },
  { id: 'companion', name: '동료 원정대', short: '동료', reset: 'daily' },
  { id: 'estate', name: '원정대 영지', short: '영지', reset: 'daily' },
  { id: 'boss', name: '월드 보스', short: '월드 보스', reset: 'weekly' },
  { id: 'rosterCompass', name: '황금 나침반 원정대 보상', short: '나침반', reset: 'weekly' },
  { id: 'aldebaran', name: '알데바란 상단', short: '상단', reset: 'weekly' },
]

export const defaultIds = (tasks: Task[]) => tasks.filter((task) => task.defaultOn).map((task) => task.id)
