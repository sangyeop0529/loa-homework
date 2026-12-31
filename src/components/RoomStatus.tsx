import { checkKey, weeklyGroups, weeklyProgress } from '../lib/progress'
import type { Checks, Member } from '../types'

interface Props {
  members: Member[]
  myId: string
  checks: Checks
}

/** 사람이 이보다 많으면 모집 목록이 먼저 보이도록 접어 둔다 */
const OPEN_LIMIT = 8

/** 사람별 주간 진행률. 누르면 캐릭터별로 남은 숙제가 펼쳐진다 */
export default function RoomStatus({ members, myId, checks }: Props) {
  return (
    <details className="card" open={members.length <= OPEN_LIMIT}>
      <summary>
        <strong>이번 주 진행</strong>
        <span className="muted">{members.length}명</span>
      </summary>
      {members.map((member) => {
        const { done, total } = weeklyProgress(member, checks)
        return (
          <details key={member.id} className="member">
            <summary>
              <strong>
                {member.nickname}
                {member.id === myId && <span className="muted"> 나</span>}
              </strong>
              <progress value={done} max={total || 1} aria-label={`${member.nickname} 주간 진행률`} />
              <span className="muted">{total > 0 ? `${done} / ${total}` : '없음'}</span>
            </summary>
            <ul className="plain">
              {weeklyGroups(member).map((group) => {
                const left = group.tasks.filter((task) => !checks.has(checkKey(group.ownerId, task.id)))
                return (
                  <li key={group.ownerId}>
                    <span>{group.name}</span>
                    <span className="muted">
                      {left.length > 0 ? left.map((task) => task.short).join(', ') : '완료'}
                    </span>
                  </li>
                )
              })}
            </ul>
          </details>
        )
      })}
    </details>
  )
}
