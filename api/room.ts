/**
 * POST   /api/room { code } → 초대 코드로 방에 들어가기
 * DELETE /api/room { id } → 방에서 나가기 (캐릭터와 체크는 남는다)
 */
import { requireMember } from './_lib/auth.js'
import { db, eq } from './_lib/db.js'
import { json, readBody, readId, route } from './_lib/http.js'
import { checkSeat, enterRoom, findRoom } from './_lib/room.js'

export const config = { regions: ['icn1'] }

export const POST = route(async (request) => {
  const me = await requireMember(request)
  const room = await findRoom((await readBody(request)).code)
  await checkSeat(room, me.id)
  await enterRoom(room.id, me.id)
  return json({ id: room.id })
})

export const DELETE = route(async (request) => {
  const me = await requireMember(request)
  const id = readId((await readBody(request)).id)
  await db.remove('room_members', { room_id: eq(id), member_id: eq(me.id) })
  return json({ ok: true })
})
