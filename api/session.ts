/**
 * POST   /api/session { nickname, pin } → 로그인
 * POST   /api/session { nickname, pin, code } → 처음 온 사람이 계정을 만들고 방에 들어가기
 * DELETE /api/session → 로그아웃
 */
import { ROSTER_TASKS, defaultIds } from '../src/data/tasks.js'
import { endSession, hashPin, startSession, verifyPin } from './_lib/auth.js'
import { DbError, db, eq, type MemberRow } from './_lib/db.js'
import { HttpError, json, readBody, readText, route } from './_lib/http.js'
import { checkSeat, enterRoom, findRoom } from './_lib/room.js'

export const config = { regions: ['icn1'] }

async function signUp(code: unknown, nickname: string, pin: string) {
  const room = await findRoom(code)
  await checkSeat(room)
  try {
    const member = await db.insert<MemberRow>('members', {
      nickname,
      pin_hash: await hashPin(pin),
      roster_tasks: defaultIds(ROSTER_TASKS),
    })
    await enterRoom(room.id, member.id)
    return member
  } catch (error) {
    if (error instanceof DbError && error.code === '23505') {
      throw new HttpError(409, '이미 있는 닉네임이에요. 내 닉네임이라면 "이미 쓰고 있어요"로 들어오세요.')
    }
    throw error
  }
}

async function logIn(nickname: string, pin: string) {
  // 닉네임이 있는지 알려 주지 않도록 두 경우의 안내를 같게 한다
  const wrong = new HttpError(403, '닉네임이나 PIN이 맞지 않아요.')
  const [member] = await db.select<MemberRow>('members', { select: '*', nickname: eq(nickname) })
  if (!member) throw wrong
  if (!(await db.rpc<boolean>('try_pin', { target: member.id }))) {
    throw new HttpError(429, 'PIN을 여러 번 틀려 잠겼어요. 1시간 안에 풀려요.')
  }
  if (member.pin_hash && !(await verifyPin(pin, member.pin_hash))) throw wrong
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
  const member = body.code === undefined ? await logIn(nickname, pin) : await signUp(body.code, nickname, pin)
  return json({ ok: true }, { 'set-cookie': await startSession(request, member.id) })
})

export const DELETE = route(async (request) => json({ ok: true }, { 'set-cookie': await endSession(request) }))
