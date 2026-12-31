/**
 * POST  /api/roster { name } → 그 캐릭터가 속한 원정대의 캐릭터 목록 (저장하지 않음)
 * PATCH /api/roster { names } → 캐릭터를 등록하거나, 이미 있으면 직업·아이템 레벨·전투력만 갱신
 */
import { CHARACTER_TASKS, MAX_CHARACTERS, MAX_GOLD_CHARACTERS, defaultIds } from '../src/data/tasks.js'
import type { ImportResult, RosterCharacter } from '../src/types.js'
import { requireMember } from './_lib/auth.js'
import { db, eq } from './_lib/db.js'
import { countGold } from './_lib/gold.js'
import { HttpError, json, readBody, readText, route } from './_lib/http.js'
import { fetchProfile, fetchSiblings, toNumber } from './_lib/lostark.js'

export const config = { regions: ['icn1'] }

export const POST = route(async (request) => {
  await requireMember(request)
  const name = readText((await readBody(request)).name, '캐릭터명', 12)
  const siblings = await fetchSiblings(name)
  if (siblings.length === 0) throw new HttpError(404, '캐릭터를 찾을 수 없어요. 이름을 확인해 주세요.')
  const roster: RosterCharacter[] = siblings
    .map((item) => ({
      name: item.CharacterName,
      server: item.ServerName,
      job: item.CharacterClassName,
      itemLevel: toNumber(item.ItemAvgLevel) ?? 0,
    }))
    .sort((a, b) => b.itemLevel - a.itemLevel)
  return json(roster)
})

export const PATCH = route(async (request) => {
  const me = await requireMember(request)
  const input = (await readBody(request)).names
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_CHARACTERS) {
    throw new HttpError(400, `캐릭터는 1~${MAX_CHARACTERS}개까지 고를 수 있어요.`)
  }
  const names = [...new Set(input.map((name) => readText(name, '캐릭터명', 12)))]
  const mine = await db.select<{ id: string; name: string }>('characters', {
    select: 'id,name',
    member_id: eq(me.id),
  })
  const added = names.filter((name) => !mine.some((character) => character.name === name))
  if (mine.length + added.length > MAX_CHARACTERS) {
    throw new HttpError(409, `캐릭터는 ${MAX_CHARACTERS}개까지 등록할 수 있어요.`)
  }

  const profiles = await Promise.all(names.map(fetchProfile))
  const result: ImportResult = { saved: [], notFound: [], noPower: [] }
  for (const [index, name] of names.entries()) {
    const profile = profiles[index]
    if (!profile) {
      result.notFound.push(name)
      continue
    }
    const power = toNumber(profile.CombatPower)
    const info = {
      job: profile.CharacterClassName,
      item_level: toNumber(profile.ItemAvgLevel),
      // 전투력이 없으면 직접 입력해 둔 값을 지우지 않는다
      ...(power === null ? {} : { combat_power: power }),
    }
    const existing = mine.find((character) => character.name === name)
    if (existing) await db.update('characters', { id: eq(existing.id) }, info)
    else {
      await db.insert('characters', {
        member_id: me.id,
        name,
        tasks: defaultIds(CHARACTER_TASKS),
        // 골드 캐릭터 자리가 다 찼으면 귀속 골드만 받는 캐릭터로 넣는다
        bound_gold: (await countGold(me.id)) >= MAX_GOLD_CHARACTERS,
        ...info,
      })
    }
    result.saved.push(name)
    if (power === null) result.noPower.push(name)
  }
  return json(result)
})
