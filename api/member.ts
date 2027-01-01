/** PATCH /api/member { nickname?, rosterTasks?, hiddenIds?, characterOrder? } → 내 닉네임, 원정대 공통 숙제, 숨긴 사람, 캐릭터 순서 바꾸기 */
import { ROSTER_TASKS } from '../src/data/tasks.js'
import { requireMember } from './_lib/auth.js'
import { DbError, db, eq } from './_lib/db.js'
import { HttpError, json, readBody, readId, readIds, readText, route } from './_lib/http.js'

export const config = { regions: ['icn1'] }

const MAX_HIDDEN = 200

function readHidden(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > MAX_HIDDEN) throw new HttpError(400, '잘못된 요청이에요.')
  return [...new Set(value.map(readId))]
}

export const PATCH = route(async (request) => {
  const me = await requireMember(request)
  const body = await readBody(request)
  const row: Record<string, unknown> = {}
  if (body.nickname !== undefined) row.nickname = readText(body.nickname, '닉네임', 12)
  if (body.rosterTasks !== undefined) row.roster_tasks = readIds(body.rosterTasks, ROSTER_TASKS)
  if (body.hiddenIds !== undefined) row.hidden_members = readHidden(body.hiddenIds)
  if (body.characterOrder !== undefined) {
    const mine = await db.select<{ id: string }>('characters', { select: 'id', member_id: eq(me.id) })
    row.character_order = readIds(body.characterOrder, mine)
  }
  if (Object.keys(row).length === 0) throw new HttpError(400, '잘못된 요청이에요.')
  try {
    await db.update('members', { id: eq(me.id) }, row)
  } catch (error) {
    if (error instanceof DbError && error.code === '23505') throw new HttpError(409, '이미 있는 닉네임이에요.')
    throw error
  }
  return json({ ok: true })
})
