import { CHARACTER_TASKS, LEVEL_NAMES, RAIDS, PARTY_LEVEL, ROSTER_TASKS, SOLO_LEVEL } from '../data/tasks'
import type { Character, Checks, LevelId, Member, Raid, Task } from '../types'

/** ownerId는 캐릭터 id, 원정대 공통 숙제는 멤버 id */
export const checkKey = (ownerId: string, taskId: string) => `${ownerId}:${taskId}`

/** 전투력으로 갈 수 있는 가장 높은 난이도. 모두 부족하면 가장 쉬운 난이도 */
export const autoLevel = (raid: Raid, combatPower: number): LevelId =>
  (raid.levels.findLast((level) => combatPower >= level.minPower) ?? raid.levels[0]).id

export const levelOf = (character: Character, raid: Raid): LevelId =>
  character.raidLevels[raid.id] ?? autoLevel(raid, character.combatPower)

/** 난이도 때문에 동료나 파티로 정해져 있는지 */
export const isModeFixed = (character: Character, raid: Raid) => {
  const level = levelOf(character, raid)
  return level === SOLO_LEVEL || level === PARTY_LEVEL
}

/** 동료 모드로 혼자 가는지 */
export const isSolo = (character: Character, raid: Raid) =>
  isModeFixed(character, raid)
    ? levelOf(character, raid) === SOLO_LEVEL
    : character.soloRaids.includes(raid.id)

/** 캐릭터가 할 숙제: 고른 레이드(난이도 포함) + 켜 둔 숙제 */
export function tasksOf(character: Character): Task[] {
  return [
    ...RAIDS.filter((raid) => character.raids.includes(raid.id)).map((raid) => {
      const level = levelOf(character, raid)
      const levelName = LEVEL_NAMES[level]
      return { ...raid, level, name: `${raid.name} ${levelName}`, short: `${raid.short} ${levelName}` }
    }),
    ...CHARACTER_TASKS.filter((task) => character.tasks.includes(task.id)),
  ]
}

export const rosterTasksOf = (member: Member): Task[] =>
  ROSTER_TASKS.filter((task) => member.rosterTasks.includes(task.id))

export function countDone(ownerId: string, tasks: Task[], checks: Checks) {
  const done = tasks.filter((task) => checks.has(checkKey(ownerId, task.id))).length
  return { done, total: tasks.length }
}

const weeklyOf = (tasks: Task[]) => tasks.filter((task) => task.reset === 'weekly')

/** 이번 주 숙제를 다 끝냈는지. 매일 숙제는 보지 않고, 주간 숙제가 없으면 false */
export function isWeekDone(ownerId: string, tasks: Task[], checks: Checks) {
  const { done, total } = countDone(ownerId, weeklyOf(tasks), checks)
  return total > 0 && done === total
}

/** 멤버의 주간 숙제를 캐릭터별, 원정대 공통으로 나눈 것 */
export function weeklyGroups(member: Member) {
  return [
    ...member.characters.map((character) => ({
      ownerId: character.id,
      name: character.name,
      tasks: weeklyOf(tasksOf(character)),
    })),
    { ownerId: member.id, name: '원정대 공통', tasks: weeklyOf(rosterTasksOf(member)) },
  ].filter((group) => group.tasks.length > 0)
}

/** 멤버의 레이드를 캐릭터별로, 갔는지와 함께 */
export const raidProgress = (member: Member, checks: Checks) =>
  member.characters
    .map((character) => ({
      character,
      raids: tasksOf(character)
        .filter((task) => task.level)
        .map((task) => ({ id: task.id, name: task.short, done: checks.has(checkKey(character.id, task.id)) })),
    }))
    .filter(({ raids }) => raids.length > 0)

/** 이 레이드를 골랐지만 아직 안 간 캐릭터를 난이도별로 묶은 것. 어려운 난이도, 높은 전투력 순 */
export function waitingFor(raid: Raid, members: Member[], checks: Checks) {
  const waiting = members
    .flatMap((member) => member.characters.map((character) => ({ member, character })))
    .filter(
      ({ character }) =>
        character.raids.includes(raid.id) && !checks.has(checkKey(character.id, raid.id)),
    )
    .sort((a, b) => b.character.combatPower - a.character.combatPower)
  const party = waiting.filter(({ character }) => !isSolo(character, raid))
  const inLevel = (id: LevelId) => party.filter(({ character }) => levelOf(character, raid) === id)

  return {
    groups: raid.levels
      .map((level) => ({ level: level.id, waiting: inLevel(level.id) }))
      .filter((group) => group.waiting.length > 0)
      .reverse(),
    /** 동료 모드로 가서 모집에서 뺀 캐릭터 수 */
    soloCount: waiting.length - party.length,
  }
}
