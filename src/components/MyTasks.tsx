import { useState } from 'react'
import { CHARACTER_TASKS, LEVEL_NAMES, RAIDS } from '../data/tasks'
import { checkKey, countDone, isWeekDone, rosterTasksOf, tasksOf } from '../lib/progress'
import { boundOnlyIds, needsGoldPick, raidGold, weeklyGold } from '../lib/gold'
import { weeklyDeadline } from '../lib/period'
import type { Character, Checks, Member, Raid, RaidId, Task } from '../types'
import Deadline from './Deadline'
import { GoldBarsIcon } from './GoldIcon'
import ModeButton from './ModeButton'

interface Props {
  me: Member
  /** 골드 캐릭터로 지정하지 않은 내 캐릭터 */
  boundIds: string[]
  /** 내 부계정 캐릭터 */
  altIds: string[]
  checks: Checks
  onToggle: (ownerId: string, taskId: string, done: boolean) => void
  onSetSolo: (characterId: string, raidId: RaidId, solo: boolean) => void
  onOpenSettings: () => void
}

const [QUEST, ...OTHER_TASKS] = CHARACTER_TASKS
const COLUMNS: Task[] = [QUEST, ...RAIDS, ...OTHER_TASKS]

const format = (gold: number) => gold.toLocaleString('ko-KR')
const raidOf = (task: Task) => RAIDS.find((raid) => raid.id === task.id)

export default function MyTasks({ me, boundIds, altIds, checks, onToggle, onSetSolo, onOpenSettings }: Props) {
  const rosterTasks = rosterTasksOf(me)
  const boundOnly = boundOnlyIds(me, boundIds, altIds)
  // 15초마다 새로 그려지므로 그때의 시각을 쓴다
  const now = Date.now()
  const deadline = weeklyDeadline(now)
  // 월·화 강조는 골드 캐릭터와 원정대 공통만 본다
  const goldMe = { ...me, characters: me.characters.filter(({ id }) => !boundOnly.includes(id)) }
  const goldLeft = weeklyGold(goldMe, boundOnly, checks)
  const isLate = (ownerId: string, tasks: Task[]) =>
    deadline === 'urgent' &&
    !boundOnly.includes(ownerId) &&
    tasks.some((task) => task.reset === 'weekly') &&
    !isWeekDone(ownerId, tasks, checks)
  /** 부계정과 골드 캐릭터 표시. 한 계정에 6개 이하면 모두 골드 캐릭터라 골드는 표시하지 않는다 */
  const tags = (characterId: string) => (
    <>
      {altIds.includes(characterId) && <span className="alt-tag">부계정</span>}
      {needsGoldPick(me, altIds, characterId) && !boundIds.includes(characterId) && (
        <span className="gold-tag">골드</span>
      )}
    </>
  )
  const power = ({ combatPower }: Character) => (
    <span className="muted power">전투력 {Math.floor(combatPower).toLocaleString('ko-KR')}</span>
  )
  /** 계정별 이번 주 골드. 부계정이 없으면 나누지 않는다 */
  const goldRows = (alt: boolean) => {
    const characters = me.characters.filter(({ id }) => altIds.includes(id) === alt)
    const { all, earned } = weeklyGold({ ...me, characters }, boundOnly, checks)
    return [
      { label: '전체 골드', got: earned.total, max: all.total },
      { label: '거래 골드', got: earned.tradable, max: all.tradable },
      { label: '귀속 골드', got: earned.total - earned.tradable, max: all.total - all.tradable },
    ]
  }
  const accounts = [
    { name: '본계정', rows: goldRows(false) },
    { name: '부계정', rows: goldRows(true) },
  ].filter(({ rows }) => rows[0].max > 0)
  const goldOf = (character: Character, raid: Raid) =>
    format(raidGold(character, raid, boundOnly.includes(character.id)).total)
  /** 방금 주간 숙제를 다 끝낸 캐릭터. 이 카드만 한 번 반짝인다 */
  const [justDone, setJustDone] = useState('')
  // 아무 캐릭터도 안 하는 숙제는 표에서 뺀다
  const columns = COLUMNS.filter((column) =>
    me.characters.some((character) => tasksOf(character).some((task) => task.id === column.id)),
  )

  const toggle = (ownerId: string, tasks: Task[], task: Task, checked: boolean) => {
    const after = new Set(checks).add(checkKey(ownerId, task.id))
    const finished = checked && !isWeekDone(ownerId, tasks, checks) && isWeekDone(ownerId, tasks, after)
    setJustDone(finished ? ownerId : '')
    onToggle(ownerId, task.id, checked)
  }

  const checkbox = (ownerId: string, tasks: Task[], task: Task, label?: string) => (
    <input
      type="checkbox"
      aria-label={label}
      checked={checks.has(checkKey(ownerId, task.id))}
      onChange={(event) => toggle(ownerId, tasks, task, event.target.checked)}
    />
  )

  const labeled = (ownerId: string, tasks: Task[], task: Task) => (
    <label key={task.id} className="task">
      {checkbox(ownerId, tasks, task)}
      <span>{task.name}</span>
      {task.reset === 'daily' && <span className="muted">매일</span>}
    </label>
  )

  // 남은 숙제가 있으면 펼치고, 다 끝나면 접는다
  const raidRow = (character: Character, tasks: Task[], task: Task, raid: Raid) => (
    <div key={task.id} className="raid-row">
      {labeled(character.id, tasks, task)}
      <ModeButton character={character} raid={raid} onSetSolo={onSetSolo} />
      <span className="number">{goldOf(character, raid)}</span>
    </div>
  )

  const card = (ownerId: string, title: string, tasks: Task[], character?: Character) => {
    const { done, total } = countDone(ownerId, tasks, checks)
    if (total === 0) return null
    const weekDone = isWeekDone(ownerId, tasks, checks)
    const state = isLate(ownerId, tasks) ? ' late' : !weekDone ? '' : justDone === ownerId ? ' done just-done' : ' done'
    const status = done === total ? '완료' : weekDone ? '주간 완료' : `${done} / ${total}`
    return (
      <details key={ownerId} className={`card${state}`} open={done < total}>
        <summary>
          <span>
            <strong>{title}</strong>
            {character && tags(character.id)}
            {character && power(character)}
          </span>
          <span className="muted status">{status}</span>
        </summary>
        {tasks.map((task) => {
          const raid = raidOf(task)
          return character && raid ? raidRow(character, tasks, task, raid) : labeled(ownerId, tasks, task)
        })}
      </details>
    )
  }

  return (
    <>
      <h2>내 숙제</h2>

      {deadline && (
        <Deadline
          me={goldMe}
          goldOnly={boundOnly.length > 0}
          checks={checks}
          level={deadline}
          now={now}
          gold={goldLeft.all.total - goldLeft.earned.total}
        />
      )}

      {accounts.length > 0 && (
        <div className="card gold">
          <strong>
            <GoldBarsIcon />
            이번 주 골드
          </strong>
          {accounts.map(({ name, rows }) => (
            <section key={name}>
              {altIds.length > 0 && <h3>{name}</h3>}
              <dl>
                {rows.map(({ label, got, max }) => (
                  <div key={label}>
                    <dt className="muted">{label}</dt>
                    <dd className="number">
                      <strong>{format(got)}</strong> / {format(max)}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      )}

      {me.characters.length === 0 && (
        <div className="card empty">
          <p>아직 등록한 캐릭터가 없어요.</p>
          <button type="button" className="primary" onClick={onOpenSettings}>
            캐릭터 추가하기
          </button>
        </div>
      )}

      <div className="phone-only stack">
        {me.characters.map((character) => card(character.id, character.name, tasksOf(character), character))}
        {card(me.id, '원정대 공통', rosterTasks)}
      </div>

      <div className="pc-only card">
        {me.characters.length > 0 && (
          <table>
            <thead>
              <tr>
                <th scope="col">캐릭터</th>
                {columns.map((task) => (
                  <th key={task.id} scope="col">
                    {raidOf(task) ? <span className="raid-head">{task.short}</span> : task.short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {me.characters.map((character) => {
                const tasks = tasksOf(character)
                const rowState = isWeekDone(character.id, tasks, checks)
                  ? 'done'
                  : isLate(character.id, tasks)
                    ? 'late'
                    : undefined
                const mine = new Map(tasks.map((task) => [task.id, task]))
                return (
                  <tr key={character.id} className={rowState}>
                    <th scope="row">
                      {character.name}
                      {tags(character.id)}
                      {power(character)}
                    </th>
                    {columns.map((column) => {
                      const task = mine.get(column.id)
                      const raid = raidOf(column)
                      return (
                        <td key={column.id}>
                          {task && (
                            <div className={raid && 'raid-cell'}>
                              <label className="cell">
                                {checkbox(character.id, tasks, task, `${character.name} ${task.name}`)}
                                {task.level && raid && (
                                  <span>
                                    {LEVEL_NAMES[task.level]}
                                    <span className="muted number">{goldOf(character, raid)}</span>
                                  </span>
                                )}
                              </label>
                              {raid && <ModeButton character={character} raid={raid} onSetSolo={onSetSolo} />}
                            </div>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
        {rosterTasks.length > 0 && (
          <div className="roster-row">
            <strong>원정대 공통</strong>
            {rosterTasks.map((task) => labeled(me.id, rosterTasks, task))}
          </div>
        )}
      </div>
    </>
  )
}
