import { db, eq } from './db.js'
import { HttpError } from './http.js'

export interface RoomRow {
  id: string
  name: string
  invite_code: string
}

export async function findRoom(code: unknown): Promise<RoomRow> {
  const normalized = typeof code === 'string' ? code.trim().toUpperCase() : ''
  if (/^[A-Z0-9]{4,20}$/.test(normalized)) {
    const [room] = await db.select<RoomRow>('rooms', { select: 'id,name,invite_code', invite_code: eq(normalized) })
    if (room) return room
  }
  throw new HttpError(404, '초대 코드를 다시 확인해 주세요.')
}
