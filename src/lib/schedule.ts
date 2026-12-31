import { periodKey } from './period'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** 하루에 하나씩 이 순서로 돈다. 2026-12-31이 첫 번째 섬 */
const ISLANDS = ['니헬타로프의 그늘', '아누스의 보물섬', '트위스터 섬', '트라이얼 아일랜드']
const FIRST_ISLAND_DAY = Date.parse('2026-12-31')
/** 화·금·일 */
const BOSS_DAYS = [2, 5, 0]
/** 월드 보스는 포탈이 열리고 최대 13분 동안 신청할 수 있다 */
const BOSS_OPEN = 13 * MINUTE

export interface GameDay {
  /** 06시에 시작하는 게임 속 하루의 날짜 (UTC 자정으로 표시) */
  date: number
  island: string
  hasBoss: boolean
}

function gameDay(date: number): GameDay {
  const turn = Math.round((date - FIRST_ISLAND_DAY) / DAY) % ISLANDS.length
  return {
    date,
    island: ISLANDS[(turn + ISLANDS.length) % ISLANDS.length],
    hasBoss: BOSS_DAYS.includes(new Date(date).getUTCDay()),
  }
}

/** 오늘부터 count일 */
export function gameDays(now: number, count: number): GameDay[] {
  const today = Date.parse(periodKey('daily', now).split(':')[1])
  return Array.from({ length: count }, (_, index) => gameDay(today + index * DAY))
}

/** date의 한국 시간 hour시부터 every 간격으로 count번 */
const slots = (date: number, hour: number, every: number, count: number) =>
  Array.from({ length: count }, (_, index) => date + (hour - 9) * HOUR + index * every)

/** 모험 섬: 06:30부터 다음 날 05:30까지 30분마다 */
const islandSlots = (day: GameDay) => slots(day.date, 6.5, 30 * MINUTE, 47)
/** 월드 보스: 11:00부터 다음 날 02:00까지 1시간마다 */
const bossSlots = (day: GameDay) => (day.hasBoss ? slots(day.date, 11, HOUR, 16) : [])

/** 지금 신청할 수 있거나 다음에 열리는 시각과 그날의 정보 */
function next(now: number, slotsOf: (day: GameDay) => number[], open = 0) {
  for (const day of gameDays(now, 7)) {
    const time = slotsOf(day).find((slot) => slot + open > now)
    if (time) return { time, day }
  }
  return null
}

export const nextIsland = (now: number) => next(now, islandSlots)
export const nextBoss = (now: number) => next(now, bossSlots, BOSS_OPEN)
