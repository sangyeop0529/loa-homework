import { useCallback, useEffect, useRef, useState } from 'react'
import type { RaidId, RoomState } from '../types'
import { ApiError, api, messageOf } from './api'
import { sortCharacters } from './order'
import { checkKey } from './progress'

const POLL_MS = 15_000
const ROOM_KEY = 'loa-homework:room'

/** 마지막에 본 방. 저장소가 막힌 브라우저에서는 기억하지 않는다 */
function loadRoomId() {
  try {
    return localStorage.getItem(ROOM_KEY)
  } catch {
    return null
  }
}
function saveRoomId(id: string) {
  try {
    localStorage.setItem(ROOM_KEY, id)
  } catch {
    // 기억하지 못해도 방은 바꿀 수 있다
  }
}

type Status = 'loading' | 'signedOut' | 'ready'

export function useRoom() {
  const [status, setStatus] = useState<Status>('loading')
  const [room, setRoom] = useState<RoomState | null>(null)
  const [error, setError] = useState('')
  /** 고른 방. 서버 응답이 오기 전까지는 room.roomId와 다를 수 있다 */
  const [roomId, setRoomId] = useState(loadRoomId)
  const wantedRoom = useRef(roomId)

  // 체크를 보내는 중에 받은 예전 상태가 화면을 덮어쓰지 않도록, 변경이 있을 때마다 번호를 올린다
  const version = useRef(0)
  const inFlight = useRef(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  const fail = useCallback((reason: unknown) => {
    if (reason instanceof ApiError && reason.status === 401) {
      setRoom(null)
      setError('')
      setStatus('signedOut')
    } else {
      setError(messageOf(reason))
    }
  }, [])

  const refresh = useCallback(async () => {
    const started = version.current
    try {
      const next = await api<RoomState>('GET', wantedRoom.current ? `state?room=${wantedRoom.current}` : 'state')
      if (started !== version.current) return
      wantedRoom.current = next.roomId
      setRoomId(next.roomId)
      setRoom(next)
      setStatus('ready')
      setError('')
    } catch (reason) {
      if (started === version.current) fail(reason)
    }
  }, [fail])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (status !== 'ready') return
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    const timer = setInterval(refreshIfVisible, POLL_MS)
    document.addEventListener('visibilitychange', refreshIfVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshIfVisible)
    }
  }, [status, refresh])

  /** 변경 요청을 순서대로 보내고, 모두 끝나면 최신 상태를 받아 온다. 성공하면 응답, 실패하면 null */
  const mutate = useCallback(
    async <T = unknown>(method: string, path: string, body?: object): Promise<T | null> => {
      version.current++
      inFlight.current++
      const request = queue.current.then(() => api<T>(method, path, body))
      queue.current = request.catch(() => undefined)
      let result: T | null = null
      let failure: unknown = null
      try {
        result = await request
      } catch (reason) {
        failure = reason
      }
      version.current++
      inFlight.current--
      if (inFlight.current === 0) await refresh()
      if (failure) fail(failure)
      return result
    },
    [fail, refresh],
  )

  const selectRoom = useCallback(
    (id: string) => {
      version.current++ // 이전 방의 응답이 늦게 와도 무시한다
      wantedRoom.current = id
      setRoomId(id)
      saveRoomId(id)
      void refresh()
    },
    [refresh],
  )

  const toggle = useCallback(
    (ownerId: string, taskId: string, done: boolean) => {
      const key = checkKey(ownerId, taskId)
      // 서버 응답을 기다리지 않고 화면부터 바꾼다
      setRoom(
        (prev) =>
          prev && {
            ...prev,
            checks: done ? [...prev.checks, key] : prev.checks.filter((item) => item !== key),
          },
      )
      void mutate('POST', 'check', { ownerId, taskId, done })
    },
    [mutate],
  )

  /** 레이드를 동료(solo)로 갈지 파티로 갈지 바꾼다 */
  const setSolo = useCallback(
    (characterId: string, raidId: RaidId, solo: boolean) => {
      const character = room?.me.characters.find((item) => item.id === characterId)
      if (!character) return
      const others = character.soloRaids.filter((id) => id !== raidId)
      const soloRaids = solo ? [...others, raidId] : others
      const apply = <T extends { characters: { id: string }[] }>(member: T): T => ({
        ...member,
        characters: member.characters.map((item) => (item.id === characterId ? { ...item, soloRaids } : item)),
      })
      setRoom((prev) => prev && { ...prev, me: apply(prev.me), members: prev.members.map(apply) })
      void mutate('PATCH', 'character', { id: characterId, soloRaids })
    },
    [mutate, room],
  )

  /** 내 캐릭터 순서를 정한다. 빈 목록이면 전투력순으로 되돌린다 */
  const setOrder = useCallback(
    (ids: string[]) => {
      setRoom(
        (prev) =>
          prev && {
            ...prev,
            me: { ...prev.me, characters: sortCharacters(prev.me.characters, ids) },
            customOrder: ids.length > 0,
          },
      )
      void mutate('PATCH', 'member', { characterOrder: ids })
    },
    [mutate],
  )

  return { status, room, roomId, error, refresh, mutate, toggle, setSolo, setOrder, selectRoom }
}
