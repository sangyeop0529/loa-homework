import { useState } from 'react'
import { raidProgress } from '../lib/progress'
import type { Checks, Member } from '../types'

interface Props {
  members: Member[]
  myId: string
  checks: Checks
  onHide: (id: string) => Promise<unknown>
}

/** 사람별 이번 주 레이드 진행률. 누르면 캐릭터별로 레이드를 갔는지 펼쳐진다 */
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
        const groups = raidProgress(member, checks)
        const raids = groups.flatMap((group) => group.raids)
        const done = raids.filter((raid) => raid.done).length
        const total = raids.length
        return (
          <details key={member.id} className="fold member">
            <summary>
              <strong>
                {member.nickname}
                {member.id === myId && <span className="muted"> 나</span>}
              </strong>
              <progress value={done} max={total || 1} aria-label={`${member.nickname} 레이드 진행률`} />
              <span className="muted">{total > 0 ? `${done} / ${total}` : '없음'}</span>
            </summary>
            {groups.map(({ character, raids }) => (
              <div key={character.id} className="went">
                <span>{character.name}</span>
                <ul className="plain">
                  {raids.map((raid) => (
                    <li key={raid.id} className={raid.done ? 'went-done' : undefined}>
                      <span>{raid.name}</span>
                      <span className={raid.done ? 'yes' : 'no'}>{raid.done ? '✓ 완료' : '안 감'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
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
