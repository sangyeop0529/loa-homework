/** POST /api/room { code } → 방 이름과 닉네임 목록 */
import { db, eq } from './_lib/db.js'
import { json, readBody, route } from './_lib/http.js'
import { findRoom } from './_lib/room.js'

export const config = { regions: ['icn1'] }

export const POST = route(async (request) => {
  const room = await findRoom((await readBody(request)).code)
  const members = await db.select<{ nickname: string }>('members', {
    select: 'nickname',
    room_id: eq(room.id),
    order: 'created_at',
  })
  return json({ name: room.name, nicknames: members.map((member) => member.nickname) })
})
