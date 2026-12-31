/** PATCH /api/member { rosterTasks } → 원정대 공통 숙제 켜고 끄기 */
import { ROSTER_TASKS } from '../src/data/tasks.js'
import { requireMember } from './_lib/auth.js'
import { db, eq } from './_lib/db.js'
import { json, readBody, readIds, route } from './_lib/http.js'

export const config = { regions: ['icn1'] }

export const PATCH = route(async (request) => {
  const me = await requireMember(request)
  const body = await readBody(request)
  await db.update('members', { id: eq(me.id) }, { roster_tasks: readIds(body.rosterTasks, ROSTER_TASKS) })
  return json({ ok: true })
})
