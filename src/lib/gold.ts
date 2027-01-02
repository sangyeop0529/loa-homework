import { MAX_GOLD_CHARACTERS, RAIDS } from '../data/tasks'
import type { Character, Checks, Member, Raid } from '../types'
import { checkKey, isSolo, levelOf } from './progress'

export interface Gold {
  total: number
  /** 거래 가능한 골드. 나머지는 귀속 */
  tradable: number
}

/** 캐릭터와 같은 계정(본계정 또는 부계정)의 내 캐릭터 */
export const sameAccount = (me: Member, altIds: string[], characterId: string) =>
  me.characters.filter(({ id }) => altIds.includes(id) === altIds.includes(characterId))

/** 한 계정에 7개 이상 등록했을 때만 골드 캐릭터 지정이 의미가 있다 */
export const needsGoldPick = (me: Member, altIds: string[], characterId: string) =>
  sameAccount(me, altIds, characterId).length > MAX_GOLD_CHARACTERS

/** 골드 캐릭터가 아니어서 귀속 골드만 받는 캐릭터 */
export const boundOnlyIds = (me: Member, boundIds: string[], altIds: string[]) =>
  boundIds.filter((id) => needsGoldPick(me, altIds, id))

/** 총액은 동료와 파티가 같고, 동료 모드이거나 골드 캐릭터가 아니면 전부 귀속이다 */
export function raidGold(character: Character, raid: Raid, boundOnly: boolean): Gold {
  const levelId = levelOf(character, raid)
  const { gold } = raid.levels.find((level) => level.id === levelId) ?? raid.levels[0]
  return { total: gold.total, tradable: boundOnly || isSolo(character, raid) ? 0 : gold.tradable }
}

/** 이번 주 고른 레이드의 골드: 받을 전체(all)와 지금까지 받은 것(earned) */
export function weeklyGold(me: Member, boundOnly: string[], checks: Checks) {
  const all: Gold = { total: 0, tradable: 0 }
  const earned: Gold = { total: 0, tradable: 0 }
  const add = (sum: Gold, gold: Gold) => {
    sum.total += gold.total
    sum.tradable += gold.tradable
  }
  for (const character of me.characters) {
    for (const raid of RAIDS.filter((item) => character.raids.includes(item.id))) {
      const gold = raidGold(character, raid, boundOnly.includes(character.id))
      add(all, gold)
      if (checks.has(checkKey(character.id, raid.id))) add(earned, gold)
    }
  }
  return { all, earned }
}
