/** GET /api/state → 방 전체 상태. 지난 기간의 체크는 빼고 보내므로 06시가 지나면 저절로 초기화된다. */
import { periodKey } from '../src/lib/period.js'
import type { Character, RaidId, RoomState } from '../src/types.js'
import { requireMember } from './_lib/auth.js'
import { db, eq, oneOf, type MemberRow } from './_lib/db.js'
import { json, route } from './_lib/http.js'
import type { RoomRow } from './_lib/room.js'

export const config = { regions: ['icn1'] }

interface CharacterRow {
  id: string
  member_id: string
  name: string
  job: string
  item_level: number | null
  combat_power: number
  raids: RaidId[]
  raid_levels: Character['raidLevels']
  tasks: string[]
}

export const GET = route(async (request) => {
  const me = await requireMember(request)
  const now = Date.now()
  const [[room], members] = await Promise.all([
    db.select<RoomRow>('rooms', { select: 'id,name,invite_code', id: eq(me.room_id) }),
    db.select<Pick<MemberRow, 'id' | 'nickname' | 'roster_tasks'>>('members', {
      select: 'id,nickname,roster_tasks',
      room_id: eq(me.room_id),
      order: 'created_at',
    }),
  ])
  const inRoom = oneOf(members.map((member) => member.id))
  const [characters, checks] = await Promise.all([
    db.select<CharacterRow>('characters', {
      select: 'id,member_id,name,job,item_level,combat_power,raids,raid_levels,tasks',
      member_id: inRoom,
      order: 'created_at',
    }),
    db.select<{ owner_id: string; task_id: string }>('checks', {
      select: 'owner_id,task_id',
      member_id: inRoom,
      period: oneOf([periodKey('daily', now), periodKey('weekly', now)]),
    }),
  ])

  const state: RoomState = {
    room: { name: room.name, inviteCode: room.invite_code },
    myId: me.id,
    members: members.map((member) => ({
      id: member.id,
      nickname: member.nickname,
      rosterTasks: member.roster_tasks,
      characters: characters
        .filter((character) => character.member_id === member.id)
        .map(({ id, name, job, item_level, combat_power, raids, raid_levels, tasks }) => ({
          id,
          name,
          job,
          itemLevel: item_level === null ? null : Number(item_level),
          combatPower: Number(combat_power),
          raids,
          raidLevels: raid_levels,
          tasks,
        })),
    })),
    checks: checks.map((check) => `${check.owner_id}:${check.task_id}`),
  }
  return json(state)
})
