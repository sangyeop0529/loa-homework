import { RAIDS } from '../data/tasks'
import { untilWeeklyReset } from '../lib/period'
import { checkKey, weeklyGroups } from '../lib/progress'
import type { Checks, Member } from '../types'

interface Props {
  me: Member
  /** 골드 캐릭터만 추린 목록이면 문구에 밝힌다 */
  goldOnly: boolean
  checks: Checks
  level: 'soon' | 'urgent'
  now: number
  /** 남은 레이드의 골드 합계 */
  gold: number
}

function leftText(ms: number) {
  const minutes = Math.max(1, Math.floor(ms / 60_000))
  const hours = Math.floor(minutes / 60)
  if (hours >= 24) return `1일 ${hours - 24}시간`
  return hours > 0 ? `${hours}시간` : `${minutes}분`
}

/** 초기화 전 월·화에 주간 숙제가 남아 있으면 보여 주는 알림 */
export default function Deadline({ me, goldOnly, checks, level, now, gold }: Props) {
  const left = weeklyGroups(me).flatMap(({ ownerId, tasks }) =>
    tasks.filter((task) => !checks.has(checkKey(ownerId, task.id))),
  )
  if (left.length === 0) return null
  const raids = left.filter((task) => RAIDS.some((raid) => raid.id === task.id)).length

  return (
    <div className={`card deadline ${level}`}>
      <strong>초기화까지 {leftText(untilWeeklyReset(now))}</strong>
      <p>
        {raids > 0
          ? `${goldOnly ? '골드 캐릭터 ' : ''}레이드 ${raids}개 남음 · ${gold.toLocaleString('ko-KR')} 골드를 놓칠 수 있어요`
          : `주간 숙제 ${left.length}개 남음`}
      </p>
    </div>
  )
}
