import type { Character } from '../types.js'

/** 직접 정한 순서대로. 정하지 않은 캐릭터는 그 뒤에 전투력 높은 순으로 둔다 */
export function sortCharacters(characters: Character[], order: string[]): Character[] {
  const rank = ({ id }: Character) => (order.includes(id) ? order.indexOf(id) : order.length)
  return [...characters].sort((a, b) => rank(a) - rank(b) || b.combatPower - a.combatPower)
}
