import { CHARACTER_TASKS, RAIDS, ROSTER_TASKS } from '../data/tasks'
import type { Character, Checks, Member, RaidId, Task } from '../types'

/** ownerId는 캐릭터 id, 원정대 공통 숙제는 멤버 id */
export const checkKey = (ownerId: string, taskId: string) => `${ownerId}:${taskId}`

/** 캐릭터가 할 숙제: 고른 레이드 + 켜 둔 숙제 */
export function tasksOf(character: Character): Task[] {
  return [
    ...RAIDS.filter((raid) => character.raids.includes(raid.id)),
    ...CHARACTER_TASKS.filter((task) => character.tasks.includes(task.id)),
  ]
}

export const rosterTasksOf = (member: Member): Task[] =>
  ROSTER_TASKS.filter((task) => member.rosterTasks.includes(task.id))

export function countDone(ownerId: string, tasks: Task[], checks: Checks) {
  const done = tasks.filter((task) => checks.has(checkKey(ownerId, task.id))).length
  return { done, total: tasks.length }
}

/** 멤버의 주간 숙제를 캐릭터별, 원정대 공통으로 나눈 것 */
export function weeklyGroups(member: Member) {
  const weekly = (tasks: Task[]) => tasks.filter((task) => task.reset === 'weekly')
  return [
    ...member.characters.map((character) => ({
      ownerId: character.id,
      name: character.name,
      tasks: weekly(tasksOf(character)),
    })),
    { ownerId: member.id, name: '원정대 공통', tasks: weekly(rosterTasksOf(member)) },
  ].filter((group) => group.tasks.length > 0)
}

export function weeklyProgress(member: Member, checks: Checks) {
  return weeklyGroups(member).reduce(
    (sum, group) => {
      const { done, total } = countDone(group.ownerId, group.tasks, checks)
      return { done: sum.done + done, total: sum.total + total }
    },
    { done: 0, total: 0 },
  )
}

/** 이 레이드를 골랐지만 아직 안 간 캐릭터. 전투력 높은 순 */
export function waitingFor(raidId: RaidId, members: Member[], checks: Checks) {
  return members
    .flatMap((member) => member.characters.map((character) => ({ member, character })))
    .filter(
      ({ character }) =>
        character.raids.includes(raidId) && !checks.has(checkKey(character.id, raidId)),
    )
    .sort((a, b) => b.character.combatPower - a.character.combatPower)
}
