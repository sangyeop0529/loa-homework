import { useState, type FormEvent } from 'react'
import { api, messageOf } from '../lib/api'

export default function Entry({ onEnter }: { onEnter: () => Promise<void> }) {
  const [isNew, setIsNew] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await api('POST', 'session', {
        nickname: data.get('nickname'),
        pin: data.get('pin'),
        ...(isNew ? { code: data.get('code') } : {}),
      })
      await onEnter()
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="entry">
      <h1>로아 숙제방</h1>
      <form className="card form" onSubmit={submit}>
        {isNew && (
          <label>
            초대 코드
            <input name="code" maxLength={20} autoCapitalize="characters" autoComplete="off" required />
          </label>
        )}
        <label>
          {isNew ? '사용할 닉네임' : '닉네임'}
          <input name="nickname" maxLength={12} autoComplete="off" required />
        </label>
        <label>
          {isNew ? '사용할 PIN (숫자 4~6자리)' : 'PIN'}
          <input
            name="pin"
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4,6}"
            title="숫자 4~6자리"
            autoComplete="off"
            maxLength={6}
            required
          />
        </label>
        <button className="primary" disabled={busy}>
          {isNew ? '시작하기' : '들어가기'}
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        className="text"
        onClick={() => {
          setIsNew(!isNew)
          setError('')
        }}
      >
        {isNew ? '이미 쓰고 있어요' : '처음 왔어요'}
      </button>
    </main>
  )
}
