import { Fragment, useMemo, useState } from 'react'
import Entry from './components/Entry'
import HiddenMembers from './components/HiddenMembers'
import MyTasks from './components/MyTasks'
import RaidRecruit from './components/RaidRecruit'
import RoomBanner from './components/RoomBanner'
import RoomPicker from './components/RoomPicker'
import RoomStatus from './components/RoomStatus'
import Schedule from './components/Schedule'
import Settings from './components/Settings'
import { THEMES } from './data/themes'
import { useRoom } from './lib/useRoom'

const TABS = [
  { id: 'mine', label: '내 숙제' },
  { id: 'party', label: '같이 가기' },
  { id: 'schedule', label: '일정' },
] as const

type TabId = (typeof TABS)[number]['id']

export default function App() {
  const { status, room, roomId, error, refresh, mutate, toggle, setSolo, setOrder, selectRoom } = useRoom()
  const [tab, setTab] = useState<TabId>('mine')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const checks = useMemo(() => new Set(room?.checks), [room])

  const enter = async () => {
    setSettingsOpen(false)
    setTab('mine')
    await refresh()
  }

  if (status === 'signedOut') return <Entry onEnter={enter} />
  if (!room) {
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

  const { me, rooms, members, hiddenIds, boundIds, altIds } = room
  const selected = rooms.find((item) => item.id === roomId)
  const theme = selected?.theme ? THEMES[selected.theme] : undefined
  const visible = members.filter((member) => !hiddenIds.includes(member.id))
  const setHidden = (id: string, hidden: boolean) =>
    mutate('PATCH', 'member', {
      hiddenIds: hidden ? [...hiddenIds, id] : hiddenIds.filter((item) => item !== id),
    })
  const panel = (id: TabId) => (tab === id ? 'panel active' : 'panel')

  return (
    <div className="app">
      <header>
        <div>
          <h1>로아 숙제방</h1>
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
        <Settings
          me={me}
          customOrder={room.customOrder}
          boundIds={boundIds}
          altIds={altIds}
          rooms={rooms}
          mutate={mutate}
          onReorder={setOrder}
          onEnterRoom={selectRoom}
        />
      ) : (
        <main className="board">
          <section className={panel('mine')}>
            <MyTasks
              me={me}
              boundIds={boundIds}
              altIds={altIds}
              checks={checks}
              onToggle={toggle}
              onSetSolo={setSolo}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          </section>
          <section className={panel('party')}>
            <h2>같이 가기</h2>
            <div className="stack">
              {rooms.length > 1 && <RoomPicker rooms={rooms} selected={roomId} onSelect={selectRoom} />}
              {rooms.length === 0 ? (
                <p className="muted">설정에서 초대 코드로 방에 들어가 주세요.</p>
              ) : roomId !== room.roomId ? (
                <p className="muted">불러오는 중…</p>
              ) : (
                // 방을 바꾸면 펼친 항목도 처음 상태로 돌아가게 key를 준다
                <Fragment key={roomId}>
                  <RoomBanner room={selected} theme={theme} count={members.length} />
                  <RaidRecruit members={visible} myId={me.id} checks={checks} theme={theme} />
                  <RoomStatus members={visible} myId={me.id} checks={checks} onHide={(id) => setHidden(id, true)} />
                  <HiddenMembers
                    members={members.filter((member) => hiddenIds.includes(member.id))}
                    onShow={(id) => setHidden(id, false)}
                  />
                </Fragment>
              )}
            </div>
          </section>
          <section className={panel('schedule')}>
            <h2>일정</h2>
            <Schedule myId={me.id} checks={checks} onToggle={toggle} />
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
