import { checkKey } from '../lib/progress'
import { gameDays, nextBoss, nextIsland } from '../lib/schedule'
import type { Checks } from '../types'

interface Props {
  myId: string
  checks: Checks
  onToggle: (ownerId: string, taskId: string, done: boolean) => void
}

const KST = 'Asia/Seoul'
const dayName = (date: number) =>
  new Date(date).toLocaleDateString('ko-KR', { day: 'numeric', weekday: 'short', timeZone: KST })
const clock = (time: number) =>
  new Date(time).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: KST })

function leftText(ms: number) {
  const minutes = Math.ceil(ms / 60_000)
  const hours = Math.floor(minutes / 60)
  if (hours >= 24) return `${Math.floor(hours / 24)}일 ${hours % 24}시간 뒤`
  return hours > 0 ? `${hours}시간 ${minutes % 60}분 뒤` : `${minutes}분 뒤`
}

/** 모험 섬과 월드 보스 시간. 체크는 원정대 공통 숙제와 같은 것이라 내 숙제에도 반영된다 */
export default function Schedule({ myId, checks, onToggle }: Props) {
  // 15초마다 새로 그려지므로 그때의 시각을 쓴다
  const now = Date.now()
  const days = gameDays(now, 7)
  const island = nextIsland(now)
  const boss = nextBoss(now)

  const card = (id: string, title: string, time: number | undefined, rule: string, doneText: string) => {
    const done = checks.has(checkKey(myId, id))
    const isToday = time !== undefined && dayName(time) === dayName(now)
    return (
      <div className="card event">
        <label className="task">
          <input type="checkbox" checked={done} onChange={(event) => onToggle(myId, id, event.target.checked)} />
          <strong>{title}</strong>
        </label>
        {done ? (
          <p className="open">{doneText}</p>
        ) : (
          time !== undefined &&
          (time <= now ? (
            <time className="open">지금 입장 가능</time>
          ) : (
            <time>
              {!isToday && `${dayName(time)} `}
              {clock(time)} <span className="muted">{leftText(time - now)}</span>
            </time>
          ))
        )}
        <p className="muted">{rule}</p>
      </div>
    )
  }

  return (
    <div className="stack">
      {card(
        'island',
        `모험 섬 · ${island?.day.island ?? days[0].island}`,
        island?.time,
        '매일 06:30 ~ 다음 날 05:30, 30분마다 · 하루 1회',
        '오늘 완료',
      )}
      {card('boss', '월드 보스 · 에온', boss?.time, '화·금·일 11:00 ~ 다음 날 02:00, 1시간마다 · 주 1회', '이번 주 완료')}
      <h3>7일 일정</h3>
      <ul className="card plain days">
        {days.map(({ date, island: name, hasBoss }, index) => (
          <li key={date}>
            <span className="muted day">{index === 0 ? '오늘' : dayName(date)}</span>
            <span className="island">{name}</span>
            {hasBoss && <span className="boss-tag">월드 보스</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
