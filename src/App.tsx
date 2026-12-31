import { useMemo, useState } from 'react'
import Entry from './components/Entry'
import MyTasks from './components/MyTasks'
import RaidRecruit from './components/RaidRecruit'
import RoomStatus from './components/RoomStatus'
import Settings from './components/Settings'
import { useRoom } from './lib/useRoom'

const TABS = [
  { id: 'mine', label: '내 숙제' },
  { id: 'room', label: '방 현황' },
  { id: 'raid', label: '레이드 모집' },
] as const

type TabId = (typeof TABS)[number]['id']

export default function App() {
  const { status, room, error, refresh, mutate, toggle } = useRoom()
  const [tab, setTab] = useState<TabId>('mine')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const checks = useMemo(() => new Set(room?.checks), [room])
  const me = room?.members.find((member) => member.id === room.myId)

  const enter = async () => {
    setSettingsOpen(false)
    setTab('mine')
    await refresh()
  }

  if (status === 'signedOut') return <Entry onEnter={enter} />
  if (!room || !me) {
    return (
      <main className="entry">
        {error ? (
          <>
            <p className="error" role="alert">
              {error}
            </p>
            <button type="button" className="secondary" onClick={() => void refresh()}>
              다시 시도
            </button>
          </>
        ) : (
          <p className="muted">불러오는 중…</p>
        )}
      </main>
    )
  }

  const panel = (id: TabId) => `panel panel-${id}${tab === id ? ' active' : ''}`

  return (
    <div className="app">
      <header>
        <div>
          <h1>{room.room.name}</h1>
          <p className="muted">{me.nickname} · 수요일 06시 초기화</p>
        </div>
        <button type="button" className="secondary" onClick={() => setSettingsOpen(!settingsOpen)}>
          {settingsOpen ? '설정 닫기' : '설정'}
        </button>
      </header>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {settingsOpen ? (
        <Settings me={me} inviteCode={room.room.inviteCode} mutate={mutate} />
      ) : (
        <main className="board">
          <section className={panel('mine')}>
            <MyTasks me={me} checks={checks} onToggle={toggle} onOpenSettings={() => setSettingsOpen(true)} />
          </section>
          <section className={panel('room')}>
            <RoomStatus members={room.members} myId={room.myId} checks={checks} />
          </section>
          <section className={panel('raid')}>
            <RaidRecruit members={room.members} checks={checks} />
          </section>
        </main>
      )}

      <nav className="tabs phone-only" aria-label="화면 이동">
        {TABS.map(({ id, label }) => {
          const current = !settingsOpen && tab === id
          return (
            <button
              key={id}
              type="button"
              aria-current={current ? 'page' : undefined}
              onClick={() => {
                setTab(id)
                setSettingsOpen(false)
              }}
            >
              {label}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
