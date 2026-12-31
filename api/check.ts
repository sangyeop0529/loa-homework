/** POST /api/check { ownerId, taskId, done } → 내 숙제 체크/해제 */
import { CHARACTER_TASKS, RAIDS, ROSTER_TASKS } from '../src/data/tasks.js'
import { periodKey } from '../src/lib/period.js'
import { requireMember } from './_lib/auth.js'
import { db, eq } from './_lib/db.js'
import { HttpError, json, readBody, readId, route } from './_lib/http.js'

export const config = { regions: ['icn1'] }

export const POST = route(async (request) => {
  const me = await requireMember(request)
  const body = await readBody(request)
  const ownerId = readId(body.ownerId)
  const isRoster = ownerId === me.id
  const task = (isRoster ? ROSTER_TASKS : [...RAIDS, ...CHARACTER_TASKS]).find((item) => item.id === body.taskId)
  if (!task || typeof body.done !== 'boolean') throw new HttpError(400, '잘못된 요청이에요.')
  if (!isRoster) {
    const mine = await db.select('characters', { select: 'id', id: eq(ownerId), member_id: eq(me.id) })
    if (mine.length === 0) throw new HttpError(403, '내 캐릭터만 체크할 수 있어요.')
  }

  if (body.done) {
    await db.upsert(
      'checks',
      { owner_id: ownerId, task_id: task.id, member_id: me.id, period: periodKey(task.reset, Date.now()) },
      'owner_id,task_id',
    )
  } else {
    await db.remove('checks', { owner_id: eq(ownerId), task_id: eq(task.id), member_id: eq(me.id) })
  }
  return json({ ok: true })
})
