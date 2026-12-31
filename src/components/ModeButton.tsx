import { isModeFixed, isSolo } from '../lib/progress'
import type { Character, Raid, RaidId } from '../types'

interface Props {
  character: Character
  raid: Raid
  onSetSolo: (characterId: string, raidId: RaidId, solo: boolean) => void
}

/** 누를 때마다 동료와 파티를 바꾼다. 난이도 때문에 정해져 있으면 글자만 보인다 */
export default function ModeButton({ character, raid, onSetSolo }: Props) {
  const solo = isSolo(character, raid)
  const name = solo ? '동료' : '파티'
  const className = solo ? 'mode solo' : 'mode party'
  if (isModeFixed(character, raid)) return <span className={className}>{name}</span>
  return (
    <button
      type="button"
      className={className}
      aria-label={`${character.name} ${raid.name} ${name}, ${solo ? '파티' : '동료'}로 바꾸기`}
      onClick={() => onSetSolo(character.id, raid.id, !solo)}
    >
      <span>{name}</span>
    </button>
  )
}
