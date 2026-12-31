import { CHARACTER_TASKS, LEVEL_NAMES, RAIDS } from '../data/tasks'
import { checkKey, countDone, levelOf, rosterTasksOf, tasksOf } from '../lib/progress'
import type { Checks, Member, Reset, Task } from '../types'

interface Props {
  me: Member
  checks: Checks
  onToggle: (ownerId: string, taskId: string, done: boolean) => void
  onOpenSettings: () => void
}

const RESET_LABEL: Record<Reset, string> = { daily: '일일', weekly: '주간' }
const [QUEST, ...OTHER_TASKS] = CHARACTER_TASKS
const COLUMNS: Task[] = [QUEST, ...RAIDS, ...OTHER_TASKS]

export default function MyTasks({ me, checks, onToggle, onOpenSettings }: Props) {
  const rosterTasks = rosterTasksOf(me)
  // 아무 캐릭터도 안 하는 숙제는 표에서 뺀다
  const columns = COLUMNS.filter((column) =>
    me.characters.some((character) => tasksOf(character).some((task) => task.id === column.id)),
  )

  const checkbox = (ownerId: string, task: Task, label?: string) => (
    <input
      type="checkbox"
      aria-label={label}
      checked={checks.has(checkKey(ownerId, task.id))}
      onChange={(event) => onToggle(ownerId, task.id, event.target.checked)}
    />
  )

  const labeled = (ownerId: string, task: Task) => (
    <label key={task.id} className="task">
      {checkbox(ownerId, task)}
      <span>{task.name}</span>
    </label>
  )

  const card = (ownerId: string, title: string, tasks: Task[], open: boolean) => {
    const { done, total } = countDone(ownerId, tasks, checks)
    return (
      <details key={ownerId} className="card" open={open}>
        <summary>
          <strong>{title}</strong>
          <span className="muted">
            {done} / {total} 완료
          </span>
        </summary>
        {(['daily', 'weekly'] as const).map((reset) => {
          const group = tasks.filter((task) => task.reset === reset)
          if (group.length === 0) return null
          return (
            <fieldset key={reset} className="task-group">
              <legend>{RESET_LABEL[reset]}</legend>
              {group.map((task) => labeled(ownerId, task))}
            </fieldset>
          )
        })}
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
        {me.characters.map((character, index) =>
          card(character.id, character.name, tasksOf(character), index === 0),
        )}
        {rosterTasks.length > 0 && card(me.id, '원정대 공통', rosterTasks, false)}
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
                const mine = new Map(tasksOf(character).map((task) => [task.id, task]))
                return (
                  <tr key={character.id}>
                    <th scope="row">{character.name}</th>
                    {columns.map((column) => {
                      const task = mine.get(column.id)
                      const raid = RAIDS.find((item) => item.id === column.id)
                      return (
                        <td key={column.id}>
                          {task ? (
                            <label className="cell">
                              {checkbox(character.id, task, `${character.name} ${task.name}`)}
                              {raid && <span className="muted">{LEVEL_NAMES[levelOf(character, raid)]}</span>}
                            </label>
                          ) : (
                            <span className="muted">–</span>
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
            {rosterTasks.map((task) => labeled(me.id, task))}
          </div>
        )}
      </div>
    </>
  )
}
