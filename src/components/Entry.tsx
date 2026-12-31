import { useState, type FormEvent } from 'react'
import { api, messageOf } from '../lib/api'

interface Lobby {
  name: string
  nicknames: string[]
}

export default function Entry({ onEnter }: { onEnter: () => Promise<void> }) {
  const [code, setCode] = useState('')
  const [lobby, setLobby] = useState<Lobby | null>(null)
  /** 고른 닉네임. 빈 문자열이면 새로 참가 */
  const [picked, setPicked] = useState<string | null>(null)
  const [nickname, setNickname] = useState('')
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = (action: () => Promise<void>) => async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
    }
  }

  const findRoom = submit(async () => {
    const found = await api<Lobby>('POST', 'room', { code })
    setLobby(found)
    setPicked(found.nicknames.length === 0 ? '' : null)
  })

  const enter = submit(async () => {
    const join = picked === ''
    await api('POST', 'session', { code, nickname: join ? nickname : picked, pin, join })
    await onEnter()
  })

  const pick = (name: string | null) => {
    setPicked(name)
    setPin('')
    setError('')
  }

  return (
    <main className="entry">
      <h1>{lobby?.name ?? '로아 숙제방'}</h1>

      {!lobby && (
        <form className="card form" onSubmit={findRoom}>
          <label>
            초대 코드
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={20}
              required
            />
          </label>
          <button className="primary" disabled={busy}>
            다음
          </button>
        </form>
      )}

      {lobby && picked === null && (
        <div className="card form">
          <p>누구로 들어갈까요?</p>
          {lobby.nicknames.map((name) => (
            <button key={name} type="button" className="secondary" onClick={() => pick(name)}>
              {name}
            </button>
          ))}
          <button type="button" className="primary" onClick={() => pick('')}>
            새로 참가하기
          </button>
        </div>
      )}

      {lobby && picked !== null && (
        <form className="card form" onSubmit={enter}>
          {picked === '' ? (
            <label>
              닉네임
              <input
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                autoComplete="off"
                maxLength={12}
                required
              />
            </label>
          ) : (
            <p>
              <strong>{picked}</strong>님, PIN을 입력해 주세요.
            </p>
          )}
          <label>
            {picked === '' ? '사용할 PIN (숫자 4~6자리)' : 'PIN'}
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]{4,6}"
              title="숫자 4~6자리"
              autoComplete="off"
              maxLength={6}
              value={pin}
              onChange={(event) => setPin(event.target.value)}
              required
            />
          </label>
          <button className="primary" disabled={busy}>
            입장
          </button>
          {lobby.nicknames.length > 0 && (
            <button type="button" className="text" onClick={() => pick(null)}>
              닉네임 다시 고르기
            </button>
          )}
        </form>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </main>
  )
}
