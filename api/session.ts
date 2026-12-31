/**
 * POST   /api/session { code, nickname, pin, join } → 입장 (join이 true면 새 닉네임으로 참가)
 * DELETE /api/session → 나가기
 */
import { ROSTER_TASKS, defaultIds } from '../src/data/tasks.js'
import { endSession, hashPin, startSession, verifyPin } from './_lib/auth.js'
import { DbError, db, eq, type MemberRow } from './_lib/db.js'
import { HttpError, json, readBody, readText, route } from './_lib/http.js'
import { findRoom } from './_lib/room.js'

export const config = { regions: ['icn1'] }

const MAX_MEMBERS = 10

async function join(roomId: string, nickname: string, pin: string) {
  const members = await db.select('members', { select: 'id', room_id: eq(roomId) })
  if (members.length >= MAX_MEMBERS) throw new HttpError(409, `한 방에는 ${MAX_MEMBERS}명까지 들어올 수 있어요.`)
  try {
    return await db.insert<MemberRow>('members', {
      room_id: roomId,
      nickname,
      pin_hash: await hashPin(pin),
      roster_tasks: defaultIds(ROSTER_TASKS),
    })
  } catch (error) {
    if (error instanceof DbError && error.code === '23505') throw new HttpError(409, '이미 있는 닉네임이에요.')
    throw error
  }
}

async function login(roomId: string, nickname: string, pin: string) {
  const members = await db.select<MemberRow>('members', { select: '*', room_id: eq(roomId) })
  const member = members.find((item) => item.nickname === nickname)
  if (!member) throw new HttpError(404, '닉네임을 찾을 수 없어요.')
  if (!(await db.rpc<boolean>('try_pin', { target: member.id }))) {
    throw new HttpError(429, 'PIN을 여러 번 틀렸어요. 10분 뒤에 다시 시도해 주세요.')
  }
  if (member.pin_hash && !(await verifyPin(pin, member.pin_hash))) throw new HttpError(403, 'PIN이 맞지 않아요.')
  await db.update('members', { id: eq(member.id) }, {
    failed_pins: 0,
    locked_until: null,
    ...(member.pin_hash ? {} : { pin_hash: await hashPin(pin) }),
  })
  return member
}

export const POST = route(async (request) => {
  const body = await readBody(request)
  const nickname = readText(body.nickname, '닉네임', 12)
  const pin = body.pin
  if (typeof pin !== 'string' || !/^\d{4,6}$/.test(pin)) throw new HttpError(400, 'PIN은 숫자 4~6자리예요.')
  const room = await findRoom(body.code)
  const member = await (body.join === true ? join : login)(room.id, nickname, pin)
  return json({ ok: true }, { 'set-cookie': await startSession(request, member.id) })
})

export const DELETE = route(async (request) => json({ ok: true }, { 'set-cookie': await endSession(request) }))
