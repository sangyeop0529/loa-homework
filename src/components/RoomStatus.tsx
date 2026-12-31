import { useState } from 'react'
import { checkKey, weeklyGroups, weeklyProgress } from '../lib/progress'
import type { Checks, Member } from '../types'

interface Props {
  members: Member[]
  myId: string
  checks: Checks
  onHide: (id: string) => Promise<unknown>
}

/** 사람별 주간 진행률. 누르면 캐릭터별로 남은 숙제가 펼쳐진다 */
export default function RoomStatus({ members, myId, checks, onHide }: Props) {
  const [busy, setBusy] = useState(false)

  const hide = async (id: string) => {
    setBusy(true)
    await onHide(id)
    setBusy(false)
  }

  return (
    <details className="card">
      <summary>
        이번 주 진행 <span className="muted">{members.length}명</span>
      </summary>
      {members.map((member) => {
        const { done, total } = weeklyProgress(member, checks)
        return (
          <details key={member.id} className="fold member">
            <summary>
              <strong>
                {member.nickname}
                {member.id === myId && <span className="muted"> 나</span>}
              </strong>
              <progress value={done} max={total || 1} aria-label={`${member.nickname} 주간 진행률`} />
              <span className="muted">{total > 0 ? `${done} / ${total}` : '없음'}</span>
            </summary>
            <ul className="plain left-list">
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
            {member.id !== myId && (
              <button
                type="button"
                className="text hide"
                disabled={busy}
                aria-label={`${member.nickname} 숨기기`}
                onClick={() => void hide(member.id)}
              >
                숨기기
              </button>
            )}
          </details>
        )
      })}
    </details>
  )
}
