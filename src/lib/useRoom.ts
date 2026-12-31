import { useCallback, useEffect, useRef, useState } from 'react'
import type { RoomState } from '../types'
import { ApiError, api, messageOf } from './api'
import { checkKey } from './progress'

const POLL_MS = 15_000

type Status = 'loading' | 'signedOut' | 'ready'

export function useRoom() {
  const [status, setStatus] = useState<Status>('loading')
  const [room, setRoom] = useState<RoomState | null>(null)
  const [error, setError] = useState('')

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
      const next = await api<RoomState>('GET', 'state')
      if (started !== version.current) return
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

  return { status, room, error, refresh, mutate, toggle }
}
