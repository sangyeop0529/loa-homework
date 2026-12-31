import { useState, type FormEvent } from 'react'
import { MAX_CHARACTERS } from '../data/tasks'
import { api, messageOf } from '../lib/api'
import type { RosterCharacter } from '../types'

interface Props {
  /** 이미 등록한 캐릭터명 */
  registered: string[]
  busy: boolean
  /** 성공하면 true */
  onImport: (names: string[]) => Promise<boolean>
}

export default function RosterImport({ registered, busy, onImport }: Props) {
  const [roster, setRoster] = useState<RosterCharacter[]>([])
  const [picked, setPicked] = useState<string[]>([])
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')
  const room = MAX_CHARACTERS - registered.length

  const search = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = new FormData(event.currentTarget).get('main')
    setSearching(true)
    setError('')
    setPicked([])
    try {
      setRoster(await api<RosterCharacter[]>('POST', 'roster', { name }))
    } catch (reason) {
      setRoster([])
      setError(messageOf(reason))
    } finally {
      setSearching(false)
    }
  }

  const submit = async () => {
    if (await onImport(picked)) {
      setPicked([])
      setRoster([])
    }
  }

  return (
    <div className="form flat">
      <form className="search" onSubmit={search}>
        <label>
          내 캐릭터명 하나만 넣으면 원정대 전체를 찾아요
          <input name="main" maxLength={12} autoComplete="off" required />
        </label>
        <button className={roster.length > 0 ? 'secondary' : 'primary'} disabled={searching}>
          {searching ? '찾는 중…' : '찾기'}
        </button>
      </form>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {roster.length > 0 && (
        <>
          <p className="muted">
            {room > 0 ? `숙제할 캐릭터를 골라 주세요. ${room}개 더 등록할 수 있어요.` : '등록할 수 있는 수를 모두 채웠어요.'}
          </p>
          <ul className="plain roster-list">
            {roster.map(({ name, server, job, itemLevel }) => {
              const already = registered.includes(name)
              const on = picked.includes(name)
              return (
                <li key={`${server}:${name}`}>
                  <label className="task">
                    <input
                      type="checkbox"
                      checked={already || on}
                      disabled={already || (!on && picked.length >= room)}
                      onChange={() => setPicked(on ? picked.filter((item) => item !== name) : [...picked, name])}
                    />
                    <span>
                      {name} <span className="muted">{job}</span>
                    </span>
                  </label>
                  <span className="muted">
                    {already ? '등록됨' : `${server} · Lv.${itemLevel.toLocaleString('ko-KR')}`}
                  </span>
                </li>
              )
            })}
          </ul>
          <button type="button" className="primary" disabled={busy || picked.length === 0} onClick={submit}>
            {picked.length > 0 ? `${picked.length}개 등록` : '등록'}
          </button>
        </>
      )}
    </div>
  )
}
