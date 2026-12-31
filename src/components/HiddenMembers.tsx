import { useState } from 'react'
import type { Member } from '../types'

interface Props {
  /** 이 방 사람 중 내가 숨긴 사람 */
  members: Member[]
  onShow: (id: string) => Promise<unknown>
}

export default function HiddenMembers({ members, onShow }: Props) {
  const [busy, setBusy] = useState(false)
  if (members.length === 0) return null

  const show = async (id: string) => {
    setBusy(true)
    await onShow(id)
    setBusy(false)
  }

  return (
    <details className="card">
      <summary>
        숨긴 사람 <span className="muted">{members.length}명</span>
      </summary>
      <ul className="plain">
        {members.map((member) => (
          <li key={member.id}>
            <span>{member.nickname}</span>
            <button
              type="button"
              className="text"
              disabled={busy}
              aria-label={`${member.nickname} 다시 보기`}
              onClick={() => void show(member.id)}
            >
              다시 보기
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}
