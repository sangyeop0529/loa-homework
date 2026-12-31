import type { Reset } from '../types'

const HOUR = 60 * 60 * 1000
const WEDNESDAY = 3

/**
 * 숙제가 속한 기간. 예) 일일 "daily:2026-12-31", 주간 "weekly:2026-12-30"(그 주 수요일)
 *
 * 한국 시간 06시가 하루의 시작이 되도록 날짜를 옮겨서 계산한다.
 * 한국은 UTC+9이고 06시에 초기화되므로 +9 -6 = +3시간.
 */
export function periodKey(reset: Reset, now: number): string {
  const day = new Date(now + 3 * HOUR)
  if (reset === 'weekly') {
    day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() - WEDNESDAY + 7) % 7))
  }
  return `${reset}:${day.toISOString().slice(0, 10)}`
}
