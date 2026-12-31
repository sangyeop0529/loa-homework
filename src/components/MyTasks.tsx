import { useState } from 'react'
import { CHARACTER_TASKS, LEVEL_NAMES, RAIDS } from '../data/tasks'
import { checkKey, countDone, rosterTasksOf, tasksOf } from '../lib/progress'
import type { Checks, Member, Task } from '../types'

interface Props {
  me: Member
  checks: Checks
  onToggle: (ownerId: string, taskId: string, done: boolean) => void
  onOpenSettings: () => void
}

const [QUEST, ...OTHER_TASKS] = CHARACTER_TASKS
const COLUMNS: Task[] = [QUEST, ...RAIDS, ...OTHER_TASKS]

export default function MyTasks({ me, checks, onToggle, onOpenSettings }: Props) {
  const rosterTasks = rosterTasksOf(me)
  /** 방금 숙제를 다 끝낸 캐릭터. 이 카드만 한 번 반짝인다 */
  const [justDone, setJustDone] = useState('')
  // 아무 캐릭터도 안 하는 숙제는 표에서 뺀다
  const columns = COLUMNS.filter((column) =>
    me.characters.some((character) => tasksOf(character).some((task) => task.id === column.id)),
  )

  const toggle = (ownerId: string, tasks: Task[], task: Task, checked: boolean) => {
    const { done, total } = countDone(ownerId, tasks, checks)
    setJustDone(checked && done === total - 1 ? ownerId : '')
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
  const card = (ownerId: string, title: string, tasks: Task[]) => {
    const { done, total } = countDone(ownerId, tasks, checks)
    if (total === 0) return null
    const state = done < total ? '' : justDone === ownerId ? ' done just-done' : ' done'
    return (
      <details key={ownerId} className={`card${state}`} open={done < total}>
        <summary>
          <strong>{title}</strong>
          <span className="muted status">{done < total ? `${done} / ${total}` : '완료'}</span>
        </summary>
        {tasks.map((task) => labeled(ownerId, tasks, task))}
      </details>
    )
  }

  return (
    <>
      <h2>내 숙제</h2>

      {me.characters.length === 0 && (
        <div className="card empty">
          <p>아직 등록한 캐릭터가 없어요.</p>
          <button type="button" className="primary" onClick={onOpenSettings}>
            캐릭터 추가하기
          </button>
        </div>
      )}

      <div className="phone-only stack">
        {me.characters.map((character) => card(character.id, character.name, tasksOf(character)))}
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
                    {task.short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {me.characters.map((character) => {
                const tasks = tasksOf(character)
                const mine = new Map(tasks.map((task) => [task.id, task]))
                const { done, total } = countDone(character.id, tasks, checks)
                return (
                  <tr key={character.id} className={total > 0 && done === total ? 'done' : undefined}>
                    <th scope="row">{character.name}</th>
                    {columns.map((column) => {
                      const task = mine.get(column.id)
                      return (
                        <td key={column.id}>
                          {task && (
                            <label className="cell">
                              {checkbox(character.id, tasks, task, `${character.name} ${task.name}`)}
                              {task.level && <span className="muted">{LEVEL_NAMES[task.level]}</span>}
                            </label>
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
