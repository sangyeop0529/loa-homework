import { useState, type FormEvent } from 'react'
import { CHARACTER_TASKS, MAX_RAIDS, RAIDS, ROSTER_TASKS } from '../data/tasks'
import type { Character, Member, Task } from '../types'

interface Props {
  me: Member
  inviteCode: string
  mutate: (method: string, path: string, body?: object) => Promise<boolean>
}

const flip = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]

export default function Settings({ me, inviteCode, mutate }: Props) {
  const [busy, setBusy] = useState(false)

  const save = async (method: string, path: string, body?: object) => {
    setBusy(true)
    const ok = await mutate(method, path, body)
    setBusy(false)
    return ok
  }

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const ok = await save('POST', 'character', {
      name: data.get('name'),
      job: data.get('job'),
      combatPower: Number(data.get('combatPower') || 0),
    })
    if (ok) form.reset()
  }

  return (
    <main className="settings stack">
      <h2>내 캐릭터</h2>
      {me.characters.length === 0 && <p className="muted">아래에서 캐릭터를 추가해 주세요.</p>}
      {me.characters.map((character) => (
        <CharacterCard key={character.id} character={character} busy={busy} save={save} />
      ))}

      <form className="card form" onSubmit={add}>
        <h3>캐릭터 추가</h3>
        <div className="form-row">
          <label>
            캐릭터명
            <input name="name" maxLength={12} autoComplete="off" required />
          </label>
          <label>
            직업
            <input name="job" maxLength={12} autoComplete="off" />
          </label>
          <label>
            전투력
            <input name="combatPower" type="number" min={0} max={1000000} step="any" inputMode="decimal" />
          </label>
        </div>
        <button className="primary" disabled={busy}>
          추가
        </button>
      </form>

      <h2>원정대 공통 숙제</h2>
      <div className="card chips-card">
        <Chips
          label="원정대 공통 숙제"
          items={ROSTER_TASKS}
          selected={me.rosterTasks}
          disabled={busy}
          onFlip={(id) => save('PATCH', 'member', { rosterTasks: flip(me.rosterTasks, id) })}
        />
      </div>

      <h2>방</h2>
      <div className="card roster-row">
        <span>
          초대 코드 <strong className="code">{inviteCode}</strong>
        </span>
        <button type="button" className="text" disabled={busy} onClick={() => save('DELETE', 'session')}>
          이 기기에서 나가기
        </button>
      </div>
    </main>
  )
}

interface CardProps {
  character: Character
  busy: boolean
  save: (method: string, path: string, body?: object) => Promise<boolean>
}

function CharacterCard({ character, busy, save }: CardProps) {
  const { id, name, job, combatPower, raids, tasks } = character

  const savePower = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void save('PATCH', 'character', { id, combatPower: Number(new FormData(event.currentTarget).get('power') || 0) })
  }

  return (
    <details className="card">
      <summary>
        <strong>{name}</strong>
        <span className="muted">
          {raids.length > 0
            ? RAIDS.filter((raid) => raids.includes(raid.id)).map((raid) => raid.name).join(', ')
            : '레이드를 골라 주세요'}
        </span>
      </summary>
      <div className="chips-card">
        <p className="muted">이번 주 레이드 (최대 {MAX_RAIDS}개)</p>
        <Chips
          label={`${name} 레이드`}
          items={RAIDS}
          selected={raids}
          disabled={busy}
          max={MAX_RAIDS}
          onFlip={(raid) => save('PATCH', 'character', { id, raids: flip(raids, raid) })}
        />
        <p className="muted">표시할 숙제</p>
        <Chips
          label={`${name} 숙제`}
          items={CHARACTER_TASKS}
          selected={tasks}
          disabled={busy}
          onFlip={(task) => save('PATCH', 'character', { id, tasks: flip(tasks, task) })}
        />
        <form className="power" onSubmit={savePower}>
          <label>
            전투력{job && ` · ${job}`}
            <input
              key={combatPower}
              name="power"
              type="number"
              min={0}
              max={1000000}
              step="any"
              inputMode="decimal"
              defaultValue={combatPower}
            />
          </label>
          <button className="secondary" disabled={busy}>
            저장
          </button>
          <button
            type="button"
            className="text danger"
            disabled={busy}
            onClick={() => {
              if (confirm(`${name} 캐릭터를 삭제할까요? 체크 기록도 함께 지워져요.`)) {
                void save('DELETE', 'character', { id })
              }
            }}
          >
            삭제
          </button>
        </form>
      </div>
    </details>
  )
}

interface ChipsProps {
  label: string
  items: Task[]
  selected: string[]
  disabled: boolean
  max?: number
  onFlip: (id: string) => void
}

function Chips({ label, items, selected, disabled, max = Infinity, onFlip }: ChipsProps) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {items.map((item) => {
        const on = selected.includes(item.id)
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={on}
            disabled={disabled || (!on && selected.length >= max)}
            onClick={() => onFlip(item.id)}
          >
            {item.name}
          </button>
        )
      })}
    </div>
  )
}
