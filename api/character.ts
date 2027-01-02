/**
 * POST   /api/character { name, job, combatPower } → 직접 추가
 * PATCH  /api/character { id, combatPower?, raids?, raidLevels?, soloRaids?, boundGold?, alt?, tasks? } → 수정
 * DELETE /api/character { id } → 삭제
 */
import { CHARACTER_TASKS, MAX_CHARACTERS, MAX_GOLD_CHARACTERS, MAX_RAIDS, RAIDS, defaultIds } from '../src/data/tasks.js'
import { requireMember } from './_lib/auth.js'
import { DbError, db, eq } from './_lib/db.js'
import { countGold } from './_lib/gold.js'
import { HttpError, json, readBody, readId, readIds, readText, route } from './_lib/http.js'

export const config = { regions: ['icn1'] }

function readPower(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1_000_000) {
    throw new HttpError(400, '전투력을 숫자로 입력해 주세요.')
  }
  return value
}

/** { 레이드 id: 난이도 id }. 빠진 레이드는 전투력에 맞춰 자동으로 정해진다 */
function readLevels(value: unknown): Record<string, string> {
  const entries = typeof value === 'object' && value !== null ? Object.entries(value) : null
  const valid = entries?.every(([raidId, levelId]) =>
    RAIDS.find((raid) => raid.id === raidId)?.levels.some((level) => level.id === levelId),
  )
  if (!entries || !valid) throw new HttpError(400, '잘못된 요청이에요.')
  return Object.fromEntries(entries)
}

export const POST = route(async (request) => {
  const me = await requireMember(request)
  const body = await readBody(request)
  const row = {
    member_id: me.id,
    name: readText(body.name, '캐릭터명', 12),
    job: readText(body.job, '직업', 12, 0),
    combat_power: readPower(body.combatPower),
    tasks: defaultIds(CHARACTER_TASKS),
  }
  const mine = await db.select('characters', { select: 'id', member_id: eq(me.id) })
  if (mine.length >= MAX_CHARACTERS) throw new HttpError(409, `캐릭터는 ${MAX_CHARACTERS}개까지 등록할 수 있어요.`)
  try {
    // 골드 캐릭터 자리가 다 찼으면 귀속 골드만 받는 캐릭터로 넣는다
    await db.insert('characters', { ...row, bound_gold: (await countGold(me.id)) >= MAX_GOLD_CHARACTERS })
  } catch (error) {
    if (error instanceof DbError && error.code === '23505') throw new HttpError(409, '이미 등록한 캐릭터예요.')
    throw error
  }
  return json({ ok: true })
})

export const PATCH = route(async (request) => {
  const me = await requireMember(request)
  const body = await readBody(request)
  const id = readId(body.id)
  const row: Record<string, unknown> = {}
  if (body.combatPower !== undefined) row.combat_power = readPower(body.combatPower)
  if (body.raids !== undefined) row.raids = readIds(body.raids, RAIDS, MAX_RAIDS)
  if (body.raidLevels !== undefined) row.raid_levels = readLevels(body.raidLevels)
  if (body.soloRaids !== undefined) row.solo_raids = readIds(body.soloRaids, RAIDS)
  if (body.boundGold !== undefined) {
    if (typeof body.boundGold !== 'boolean') throw new HttpError(400, '잘못된 요청이에요.')
    if (!body.boundGold) {
      const [target] = await db.select<{ alt_account?: boolean }>('characters', {
        select: '*',
        id: eq(id),
        member_id: eq(me.id),
      })
      if ((await countGold(me.id, target?.alt_account, id)) >= MAX_GOLD_CHARACTERS) {
        throw new HttpError(409, `골드 캐릭터는 ${MAX_GOLD_CHARACTERS}개까지 지정할 수 있어요.`)
      }
    }
    row.bound_gold = body.boundGold
  }
  if (body.alt !== undefined) {
    if (typeof body.alt !== 'boolean') throw new HttpError(400, '잘못된 요청이에요.')
    row.alt_account = body.alt
    // 옮겨 간 계정에 골드 캐릭터 자리가 있으면 골드 캐릭터로 둔다
    row.bound_gold = (await countGold(me.id, body.alt, id)) >= MAX_GOLD_CHARACTERS
  }
  if (body.tasks !== undefined) row.tasks = readIds(body.tasks, CHARACTER_TASKS)
  if (Object.keys(row).length === 0) throw new HttpError(400, '잘못된 요청이에요.')
  const updated = await db.update('characters', { id: eq(id), member_id: eq(me.id) }, row)
  if (updated.length === 0) throw new HttpError(404, '캐릭터를 찾을 수 없어요.')
  return json({ ok: true })
})

export const DELETE = route(async (request) => {
  const me = await requireMember(request)
  const id = readId((await readBody(request)).id)
  const removed = await db.remove('characters', { id: eq(id), member_id: eq(me.id) })
  if (removed.length === 0) throw new HttpError(404, '캐릭터를 찾을 수 없어요.')
  await db.remove('checks', { owner_id: eq(id), member_id: eq(me.id) })
  return json({ ok: true })
})
