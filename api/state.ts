/**
 * GET /api/state?room=방id → 내 정보, 내 방 목록, 고른 방의 사람들
 * room이 없거나 내가 없는 방이면 첫 번째 방을 돌려준다.
 * 지난 기간의 체크는 빼고 보내므로 06시가 지나면 저절로 초기화된다.
 */
import { sortCharacters } from '../src/lib/order.js'
import { periodKey } from '../src/lib/period.js'
import type { Character, Member, RaidId, RoomState } from '../src/types.js'
import { requireMember } from './_lib/auth.js'
import { db, eq, oneOf, type MemberRow } from './_lib/db.js'
import { json, route } from './_lib/http.js'
import type { RoomRow } from './_lib/room.js'

export const config = { regions: ['icn1'] }

type PublicMember = Pick<MemberRow, 'id' | 'nickname' | 'roster_tasks'>

interface CharacterRow {
  id: string
  member_id: string
  name: string
  job: string
  item_level: number | null
  combat_power: number
  raids: RaidId[]
  raid_levels: Character['raidLevels']
  solo_raids: RaidId[]
  bound_gold: boolean
  alt_account?: boolean
  tasks: string[]
}

async function roomsOf(memberId: string): Promise<RoomRow[]> {
  const seats = await db.select<{ room_id: string }>('room_members', { select: 'room_id', member_id: eq(memberId) })
  if (seats.length === 0) return []
  return db.select<RoomRow>('rooms', {
    select: 'id,name,invite_code,theme',
    id: oneOf(seats.map((seat) => seat.room_id)),
    order: 'created_at',
  })
}

async function membersOf(roomId: string): Promise<PublicMember[]> {
  const seats = await db.select<{ member_id: string }>('room_members', {
    select: 'member_id',
    room_id: eq(roomId),
    order: 'joined_at',
  })
  const ids = seats.map((seat) => seat.member_id)
  const members = await db.select<PublicMember>('members', { select: 'id,nickname,roster_tasks', id: oneOf(ids) })
  return members.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
}

export const GET = route(async (request) => {
  const me = await requireMember(request)
  const now = Date.now()
  const rooms = await roomsOf(me.id)
  const wanted = new URL(request.url).searchParams.get('room')
  const room = rooms.find((item) => item.id === wanted) ?? rooms[0]
  const members = room ? await membersOf(room.id) : []

  const people = oneOf([...new Set([me.id, ...members.map((member) => member.id)])])
  const [characters, checks] = await Promise.all([
    db.selectAll<CharacterRow>('characters', {
      select: '*', // 008 SQL을 실행하기 전에는 alt_account가 없다
      member_id: people,
      order: 'created_at,id',
    }),
    db.selectAll<{ owner_id: string; task_id: string }>('checks', {
      select: 'owner_id,task_id',
      member_id: people,
      period: oneOf([periodKey('daily', now), periodKey('weekly', now)]),
      order: 'owner_id,task_id',
    }),
  ])

  const toMember = (member: PublicMember): Member => ({
    id: member.id,
    nickname: member.nickname,
    rosterTasks: member.roster_tasks,
    characters: characters
      .filter((character) => character.member_id === member.id)
      .map(({ id, name, job, item_level, combat_power, raids, raid_levels, solo_raids, tasks }) => ({
        id,
        name,
        job,
        itemLevel: item_level === null ? null : Number(item_level),
        combatPower: Number(combat_power),
        raids,
        raidLevels: raid_levels,
        soloRaids: solo_raids,
        tasks,
      })),
  })

  const mine = toMember(me)
  const order = me.character_order ?? [] // 007 SQL을 실행하기 전에는 없다
  const state: RoomState = {
    me: { ...mine, characters: sortCharacters(mine.characters, order) },
    rooms: rooms.map(({ id, name, invite_code, theme }) => ({ id, name, inviteCode: invite_code, theme })),
    roomId: room?.id ?? null,
    members: members.map(toMember),
    hiddenIds: me.hidden_members,
    customOrder: order.length > 0,
    boundIds: characters.filter((row) => row.member_id === me.id && row.bound_gold).map((row) => row.id),
    altIds: characters.filter((row) => row.member_id === me.id && row.alt_account).map((row) => row.id),
    checks: checks.map((check) => `${check.owner_id}:${check.task_id}`),
  }
  return json(state)
})
