import type { CSSProperties } from 'react'
import { THEMES } from '../data/themes'
import type { Room } from '../types'

/** 꾸민 방에만 나오는 배너 */
export default function RoomBanner({ room, count }: { room?: Room; count: number }) {
  const theme = room?.theme ? THEMES[room.theme] : undefined
  if (!room || !theme) return null
  return (
    <div className="room-banner" style={{ '--room': theme.color } as CSSProperties}>
      <img src={theme.image} alt="" />
      <div>
        <strong>{room.name}</strong>
        <span className="muted">멤버 {count}명</span>
      </div>
    </div>
  )
}
