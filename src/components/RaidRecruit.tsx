import { useState } from 'react'
import { LEVEL_NAMES, RAIDS, SOLO_LEVEL } from '../data/tasks'
import { waitingFor } from '../lib/progress'
import type { Checks, Member, RaidId } from '../types'

interface Props {
  members: Member[]
  checks: Checks
}

export default function RaidRecruit({ members, checks }: Props) {
  const [selected, setSelected] = useState<RaidId>('belgardin')

  return (
    <>
      <h2>레이드 모집</h2>
      <p className="muted">이번 주 아직 안 간 캐릭터</p>

      <div className="raid-picker phone-only">
        {RAIDS.map((raid) => (
          <button
            key={raid.id}
            type="button"
            aria-pressed={raid.id === selected}
            onClick={() => setSelected(raid.id)}
          >
            {raid.name}
          </button>
        ))}
      </div>

      {/* 폰은 고른 레이드만, PC는 3개를 나란히 보여준다 (App.css) */}
      <div className="raid-columns">
        {RAIDS.map((raid) => {
          const { groups, soloCount } = waitingFor(raid, members, checks)
          return (
            <div key={raid.id} className={raid.id === selected ? 'card raid selected' : 'card raid'}>
              <h3>{raid.name}</h3>
              {groups.length === 0 && <p className="muted">기다리는 캐릭터가 없어요.</p>}
              {groups.map(({ level, waiting }) => (
                <section key={level} className="level">
                  <h4>
                    {LEVEL_NAMES[level]} <span className="muted">{waiting.length}캐릭</span>
                  </h4>
                  <ul className="plain">
                    {waiting.map(({ member, character }) => (
                      <li key={character.id}>
                        <span>
                          <strong>{member.nickname}</strong> {character.name}
                          {character.job && <span className="muted"> · {character.job}</span>}
                        </span>
                        <span className="muted">
                          {character.itemLevel !== null && `Lv.${character.itemLevel.toLocaleString('ko-KR')} · `}
                          전투력 {character.combatPower.toLocaleString('ko-KR')}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              {soloCount > 0 && (
                <p className="muted solo">
                  혼자 도는 {LEVEL_NAMES[SOLO_LEVEL]} {soloCount}캐릭은 뺐어요.
                </p>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
