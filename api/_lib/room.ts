import { db, eq } from './db.js'
import { HttpError } from './http.js'

export const MAX_ROOM_MEMBERS = 30

export interface RoomRow {
  id: string
  name: string
  invite_code: string
  theme: string | null
}

export async function findRoom(code: unknown): Promise<RoomRow> {
  const normalized = typeof code === 'string' ? code.trim().toUpperCase() : ''
  if (/^[A-Z0-9]{4,20}$/.test(normalized)) {
    const [room] = await db.select<RoomRow>('rooms', { select: 'id,name,invite_code,theme', invite_code: eq(normalized) })
    if (room) return room
  }
  throw new HttpError(404, '초대 코드를 다시 확인해 주세요.')
}

/** 방에 자리가 있는지 확인한다. memberId가 이미 들어와 있으면 통과 */
export async function checkSeat(room: RoomRow, memberId?: string) {
  const seats = await db.select<{ member_id: string }>('room_members', { select: 'member_id', room_id: eq(room.id) })
  if (seats.length >= MAX_ROOM_MEMBERS && !seats.some((seat) => seat.member_id === memberId)) {
    throw new HttpError(409, `${room.name}이 가득 찼어요. (${MAX_ROOM_MEMBERS}명)`)
  }
}

export const enterRoom = (roomId: string, memberId: string) =>
  db.upsert('room_members', { room_id: roomId, member_id: memberId }, 'room_id,member_id')
