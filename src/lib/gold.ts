import { MAX_GOLD_CHARACTERS, RAIDS } from '../data/tasks'
import type { Character, Checks, Member, Raid } from '../types'
import { checkKey, isSolo, levelOf } from './progress'

export interface Gold {
  total: number
  /** 거래 가능한 골드. 나머지는 귀속 */
  tradable: number
}

/** 7개 이상 등록했을 때만 골드 캐릭터 지정이 의미가 있다 */
export const needsGoldPick = (member: Member) => member.characters.length > MAX_GOLD_CHARACTERS

/** 골드 캐릭터가 아니어서 귀속 골드만 받는지 */
export const isBoundOnly = (member: Member, boundIds: string[], characterId: string) =>
  needsGoldPick(member) && boundIds.includes(characterId)

/** 총액은 동료와 파티가 같고, 동료 모드이거나 골드 캐릭터가 아니면 전부 귀속이다 */
export function raidGold(character: Character, raid: Raid, boundOnly: boolean): Gold {
  const levelId = levelOf(character, raid)
  const { gold } = raid.levels.find((level) => level.id === levelId) ?? raid.levels[0]
  return { total: gold.total, tradable: boundOnly || isSolo(character, raid) ? 0 : gold.tradable }
}

/** 이번 주 고른 레이드의 골드: 받을 전체(all)와 지금까지 받은 것(earned) */
export function weeklyGold(me: Member, boundIds: string[], checks: Checks) {
  const all: Gold = { total: 0, tradable: 0 }
  const earned: Gold = { total: 0, tradable: 0 }
  const add = (sum: Gold, gold: Gold) => {
    sum.total += gold.total
    sum.tradable += gold.tradable
  }
  for (const character of me.characters) {
    const boundOnly = isBoundOnly(me, boundIds, character.id)
    for (const raid of RAIDS.filter((item) => character.raids.includes(item.id))) {
      const gold = raidGold(character, raid, boundOnly)
      add(all, gold)
      if (checks.has(checkKey(character.id, raid.id))) add(earned, gold)
    }
  }
  return { all, earned }
}
