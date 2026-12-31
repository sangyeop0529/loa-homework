import { LEVEL_NAMES, RAIDS, SOLO_LEVEL } from '../data/tasks'
import { waitingFor } from '../lib/progress'
import type { Character, Checks, LevelId, Member, Raid } from '../types'

interface Props {
  members: Member[]
  myId: string
  checks: Checks
}

interface Group {
  raid: Raid
  level: LevelId
  people: { member: Member; characters: Character[] }[]
}

/** 레이드·난이도별로 이번 주에 아직 안 간 사람. 내가 갈 것만 위에 두고 나머지는 접는다 */
export default function RaidRecruit({ members, myId, checks }: Props) {
  const groups: Group[] = RAIDS.flatMap((raid) =>
    waitingFor(raid, members, checks).groups.map(({ level, waiting }) => ({
      raid,
      level,
      people: members
        .map((member) => ({
          member,
          characters: waiting.filter((item) => item.member.id === member.id).map((item) => item.character),
        }))
        .filter((person) => person.characters.length > 0),
    })),
  )
  const isMine = (group: Group) => group.people.some((person) => person.member.id === myId)
  const mine = groups.filter(isMine)
  const others = groups.filter((group) => !isMine(group))
  const me = members.filter((member) => member.id === myId)
  const hasSolo = RAIDS.some((raid) => waitingFor(raid, me, checks).soloCount > 0)

  const row = (group: Group) => (
    <RaidRow key={`${group.raid.id}:${group.level}`} group={group} myId={myId} />
  )

  return (
    <>
      <h3>내가 갈 레이드</h3>
      {mine.length > 0 ? <div className="card">{mine.map(row)}</div> : <p className="muted">같이 갈 레이드가 없어요.</p>}
      {hasSolo && <p className="muted">혼자 도는 {LEVEL_NAMES[SOLO_LEVEL]} 난이도는 표시하지 않아요.</p>}
      {others.length > 0 && (
        <details className="card">
          <summary>
            다른 레이드 <span className="muted">{others.length}개</span>
          </summary>
          {others.map(row)}
        </details>
      )}
    </>
  )
}

function RaidRow({ group, myId }: { group: Group; myId: string }) {
  const { raid, level, people } = group
  // 인원은 같이 갈 상대가 몇 명인지 알 수 있게 나를 빼고 센다
  const partners = people.filter((person) => person.member.id !== myId)
  const count = partners.reduce((sum, person) => sum + person.characters.length, 0)

  return (
    <details className="fold">
      <summary>
        <strong>
          {raid.name} {LEVEL_NAMES[level]}
        </strong>
        <span className="muted">{count > 0 ? `${partners.length}명 · ${count}캐릭` : '나만 남음'}</span>
      </summary>
      <ul className="plain people">
        {people.map(({ member, characters }) => (
          <li key={member.id}>
            <span>
              {member.nickname}
              {member.id === myId && <span className="muted"> 나</span>}
            </span>
            <span className="muted">
              {characters
                .map(({ name, job, combatPower }) =>
                  [name, job, Math.floor(combatPower).toLocaleString('ko-KR')].filter(Boolean).join(' '),
                )
                .join(', ')}
            </span>
          </li>
        ))}
      </ul>
    </details>
  )
}
