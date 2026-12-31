import type { CSSProperties } from 'react'
import { LEVEL_NAMES, RAIDS } from '../data/tasks'
import type { Theme } from '../data/themes'
import { waitingFor } from '../lib/progress'
import type { Character, Checks, LevelId, Member, Raid } from '../types'

interface Props {
  members: Member[]
  myId: string
  checks: Checks
  /** 방 꾸미기. star가 있으면 그 사람을 강조한다 */
  theme?: Theme
}

interface Person {
  member: Member
  /** 전투력 높은 순 */
  characters: Character[]
}

interface Level {
  id: LevelId
  /** 나, 방의 주인공, 나머지(전투력 높은 순) */
  people: Person[]
}

interface RaidGroup {
  raid: Raid
  levels: Level[]
}

/** 이번 주에 아직 안 간 사람을 레이드 > 난이도로 묶은 목록. 내가 갈 난이도만 위에 두고 나머지는 접는다 */
export default function RaidRecruit({ members, myId, checks, theme }: Props) {
  const raids: RaidGroup[] = RAIDS.map((raid) => ({
    raid,
    levels: waitingFor(raid, members, checks).groups.map(({ level, waiting }) => {
      const people = new Map<string, Person>()
      for (const { member, character } of waiting) {
        const person = people.get(member.id) ?? { member, characters: [] }
        person.characters.push(character)
        people.set(member.id, person)
      }
      const list = [...people.values()]
      const rank = ({ member }: Person) => (member.id === myId ? 0 : member.nickname === theme?.star?.nickname ? 1 : 2)
      return { id: level, people: list.sort((a, b) => rank(a) - rank(b)) }
    }),
  }))
  const pick = (mine: boolean) =>
    raids
      .map(({ raid, levels }) => ({
        raid,
        levels: levels.filter((level) => (level.people[0].member.id === myId) === mine),
      }))
      .filter((group) => group.levels.length > 0)
  const mine = pick(true)
  const others = pick(false)
  const me = members.filter((member) => member.id === myId)
  const hasSolo = RAIDS.some((raid) => waitingFor(raid, me, checks).soloCount > 0)

  return (
    <>
      <h3>내가 갈 레이드</h3>
      {mine.length === 0 && <p className="muted">같이 갈 레이드가 없어요.</p>}
      {mine.map((group) => (
        <div key={group.raid.id} className="card">
          <RaidSection group={group} myId={myId} theme={theme} />
        </div>
      ))}
      {hasSolo && <p className="muted">동료 모드로 가는 캐릭터는 표시하지 않아요.</p>}
      {others.length > 0 && (
        <details className="card">
          <summary>
            다른 레이드·난이도{' '}
            <span className="muted">{others.reduce((sum, group) => sum + group.levels.length, 0)}개</span>
          </summary>
          {others.map((group) => (
            <RaidSection key={group.raid.id} group={group} myId={myId} theme={theme} />
          ))}
        </details>
      )}
    </>
  )
}

function RaidSection({ group, myId, theme }: { group: RaidGroup; myId: string; theme?: Theme }) {
  const star = theme?.star
  const isStar = (member: Member) => member.nickname === star?.nickname
  return (
    <section className="raid">
      <h4>{group.raid.name}</h4>
      {group.levels.map(({ id, people }) => {
        // 인원은 같이 갈 상대가 몇 명인지 알 수 있게 나를 빼고 센다
        const partners = people.filter((person) => person.member.id !== myId)
        const minPower = group.raid.levels.find((level) => level.id === id)?.minPower ?? 0
        const count = partners.reduce((sum, person) => sum + person.characters.length, 0)
        return (
          <details key={id} className="fold">
            <summary>
              <span>
                <span data-level={id}>{LEVEL_NAMES[id]}</span>
                <span className="muted cut">전투력 {minPower.toLocaleString('ko-KR')} 이상</span>
              </span>
              {partners.some(({ member }) => isStar(member)) && <img className="face" src={theme?.image} alt={star?.name} />}
              <span className="muted">{count > 0 ? `${partners.length}명 · ${count}캐릭` : '나만 남음'}</span>
            </summary>
            {people.map(({ member, characters }) => (
              <div
                key={member.id}
                className={isStar(member) ? 'person star' : member.id === myId ? 'person mine' : 'person'}
                style={isStar(member) ? ({ '--room': theme?.color } as CSSProperties) : undefined}
              >
                <strong>{member.id === myId ? '나' : isStar(member) ? star?.name : member.nickname}</strong>
                <ul className="plain">
                  {characters.map(({ id: characterId, name, job, combatPower }) => (
                    <li key={characterId}>
                      <span>
                        {name} <span className="muted">{job}</span>
                      </span>
                      <span className={combatPower < minPower ? 'number under' : 'number'}>
                        {combatPower < minPower && <small>부족</small>}
                        {Math.floor(combatPower).toLocaleString('ko-KR')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </details>
        )
      })}
    </section>
  )
}
