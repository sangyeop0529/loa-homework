import { checkKey, weeklyGroups, weeklyProgress } from '../lib/progress'
import type { Checks, Member } from '../types'

interface Props {
  members: Member[]
  myId: string
  checks: Checks
}

export default function RoomStatus({ members, myId, checks }: Props) {
  return (
    <>
      <h2>방 현황</h2>
      <div className="stack">
        {members.map((member) => {
          const { done, total } = weeklyProgress(member, checks)
          const groups = weeklyGroups(member)
          return (
            <details key={member.id} className="card">
              <summary>
                <strong>
                  {member.nickname}
                  {member.id === myId && <span className="muted"> (나)</span>}
                </strong>
                <span className="muted">
                  주간 {done} / {total}
                </span>
                <progress value={done} max={total || 1} aria-label={`${member.nickname} 주간 진행률`} />
              </summary>
              {groups.length === 0 && <p className="muted">아직 등록한 주간 숙제가 없어요.</p>}
              <ul className="plain">
                {groups.map((group) => {
                  const left = group.tasks.filter((task) => !checks.has(checkKey(group.ownerId, task.id)))
                  return (
                    <li key={group.ownerId}>
                      <span>{group.name}</span>
                      <span className="muted">
                        {left.length > 0 ? `남음: ${left.map((task) => task.short).join(', ')}` : '모두 완료'}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </details>
          )
        })}
      </div>
    </>
  )
}
