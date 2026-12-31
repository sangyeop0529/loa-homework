import { LEVEL_NAMES, RAIDS, SOLO_LEVEL } from '../data/tasks'
import { waitingFor } from '../lib/progress'
import type { Checks, Member } from '../types'

interface Props {
  members: Member[]
  checks: Checks
}

/** 레이드·난이도별로 이번 주에 아직 안 간 캐릭터 */
export default function RaidRecruit({ members, checks }: Props) {
  const raids = RAIDS.map((raid) => ({ raid, ...waitingFor(raid, members, checks) }))
  const groups = raids.flatMap(({ raid, groups }) => groups.map((group) => ({ raid, ...group })))
  const hasSolo = raids.some(({ soloCount }) => soloCount > 0)

  return (
    <>
      <h3>아직 안 간 캐릭터</h3>
      {groups.length === 0 && <p className="muted">같이 갈 캐릭터가 없어요.</p>}
      {groups.map(({ raid, level, waiting }) => (
        <section key={`${raid.id}:${level}`} className="card raid">
          <h4>
            {raid.name} {LEVEL_NAMES[level]}
          </h4>
          <ul className="plain">
            {waiting.map(({ member, character }) => (
              <li key={character.id}>
                <span>
                  {member.nickname}{' '}
                  <span className="muted">
                    {character.name}
                    {character.job && ` · ${character.job}`}
                  </span>
                </span>
                <span className="muted">전투력 {character.combatPower.toLocaleString('ko-KR')}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {hasSolo && <p className="muted">혼자 도는 {LEVEL_NAMES[SOLO_LEVEL]} 난이도는 표시하지 않아요.</p>}
    </>
  )
}
