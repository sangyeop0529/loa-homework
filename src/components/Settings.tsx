import { useState, type FormEvent } from 'react'
import { CHARACTER_TASKS, LEVEL_NAMES, MAX_GOLD_CHARACTERS, MAX_RAIDS, RAIDS, ROSTER_TASKS } from '../data/tasks'
import { setAppearance, useAppearance, type Appearance } from '../lib/appearance'
import { needsGoldPick, sameAccount } from '../lib/gold'
import { autoLevel, levelOf } from '../lib/progress'
import type { Character, ImportResult, Member, RaidId, Room, Task } from '../types'
import InstallApp from './InstallApp'
import ReorderList from './ReorderList'
import RosterImport from './RosterImport'

type Mutate = <T = unknown>(method: string, path: string, body?: object) => Promise<T | null>

interface Props {
  me: Member
  customOrder: boolean
  boundIds: string[]
  altIds: string[]
  rooms: Room[]
  mutate: Mutate
  onReorder: (ids: string[]) => void
  onEnterRoom: (id: string) => void
}

const APPEARANCES: { id: Appearance; name: string }[] = [
  { id: 'dark', name: '어둡게' },
  { id: 'light', name: '밝게' },
  { id: 'auto', name: '기기 설정대로' },
]

const flip = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]

export default function Settings({ me, customOrder, boundIds, altIds, rooms, mutate, onReorder, onEnterRoom }: Props) {
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [renamed, setRenamed] = useState(false)
  const [reordering, setReordering] = useState(false)
  const [resets, setResets] = useState(0)
  const appearance = useAppearance()

  const save = async <T,>(method: string, path: string, body?: object): Promise<T | null> => {
    setBusy(true)
    setNotice('')
    const result = await mutate<T>(method, path, body)
    setBusy(false)
    return result
  }

  /** 새 캐릭터는 등록하고, 이미 있는 캐릭터는 레벨·전투력만 갱신한다 */
  const importCharacters = async (names: string[]) => {
    const result = await save<ImportResult>('PATCH', 'roster', { names })
    if (!result) return false
    setNotice(
      [
        result.saved.length > 0 && `${result.saved.length}개 캐릭터 정보를 가져왔어요.`,
        result.notFound.length > 0 && `찾지 못한 캐릭터: ${result.notFound.join(', ')}`,
        result.noPower.length > 0 && `전투력은 직접 입력해 주세요: ${result.noPower.join(', ')}`,
      ]
        .filter(Boolean)
        .join(' '),
    )
    return true
  }

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const saved = await save('POST', 'character', {
      name: data.get('name'),
      job: data.get('job'),
      combatPower: Number(data.get('combatPower') || 0),
    })
    if (saved) form.reset()
  }

  const rename = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setRenamed(false)
    const nickname = String(new FormData(event.currentTarget).get('nickname')).trim()
    if (nickname === me.nickname) return
    if (await save('PATCH', 'member', { nickname })) setRenamed(true)
  }

  const enterRoom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const entered = await save<{ id: string }>('POST', 'room', { code: new FormData(form).get('code') })
    if (!entered) return
    form.reset()
    onEnterRoom(entered.id)
  }

  return (
    <main className="settings stack">
      <div className="title-row">
        <h2>내 캐릭터</h2>
        {reordering ? (
          <div>
            {customOrder && (
              <button type="button" className="text" onClick={() => {
                  onReorder([])
                  setResets(resets + 1)
                }}>
                전투력순으로
              </button>
            )}
            <button type="button" className="secondary" onClick={() => setReordering(false)}>
              완료
            </button>
          </div>
        ) : (
          <div>
            {me.characters.length > 1 && (
              <button type="button" className="text" disabled={busy} onClick={() => setReordering(true)}>
                순서 바꾸기
              </button>
            )}
            {me.characters.length > 0 && (
              <button
                type="button"
                className="text"
                disabled={busy}
                onClick={() => importCharacters(me.characters.map((character) => character.name))}
              >
                {busy ? '처리 중…' : '레벨·전투력 갱신'}
              </button>
            )}
          </div>
        )}
      </div>
      {notice && <p role="status">{notice}</p>}
      {reordering && (
        <>
          <p className="muted">≡를 잡고 위아래로 끌어서 옮기세요. 바로 저장돼요.</p>
          {/* 전투력순으로 되돌리면 목록을 새로 그린다 */}
          <ReorderList key={resets} characters={me.characters} onChange={onReorder} />
        </>
      )}
      {!reordering && me.characters.map((character) => (
        <CharacterCard
          key={character.id}
          character={character}
          goldPick={
            needsGoldPick(me, altIds, character.id)
              ? {
                  on: !boundIds.includes(character.id),
                  full:
                    sameAccount(me, altIds, character.id).filter(({ id }) => !boundIds.includes(id)).length >=
                    MAX_GOLD_CHARACTERS,
                }
              : null
          }
          alt={altIds.includes(character.id)}
          busy={busy}
          save={save}
        />
      ))}

      <details className="card" open={me.characters.length === 0}>
        <summary>캐릭터 추가</summary>
        <RosterImport
          registered={me.characters.map((character) => character.name)}
          busy={busy}
          onImport={importCharacters}
        />

        <details>
          <summary className="muted">이름으로 찾을 수 없다면 직접 추가</summary>
          <form className="form flat" onSubmit={add}>
            <div className="form-row">
              <label>
                캐릭터명
                <input name="name" maxLength={12} autoComplete="off" required />
              </label>
              <label>
                직업
                <input name="job" maxLength={12} autoComplete="off" />
              </label>
              <label>
                전투력
                <input name="combatPower" type="number" min={0} max={1000000} step="any" inputMode="decimal" />
              </label>
            </div>
            <button className="primary" disabled={busy}>
              추가
            </button>
          </form>
        </details>
      </details>

      <h2>원정대 공통 숙제</h2>
      <div className="card chips-card">
        <Chips
          label="원정대 공통 숙제"
          items={ROSTER_TASKS}
          selected={me.rosterTasks}
          disabled={busy}
          onFlip={(id) => save('PATCH', 'member', { rosterTasks: flip(me.rosterTasks, id) })}
        />
      </div>

      <h2>화면</h2>
      <div className="card chips-card">
        <div className="chips" role="group" aria-label="화면 밝기">
          {APPEARANCES.map(({ id, name }) => (
            <button key={id} type="button" aria-pressed={appearance === id} onClick={() => setAppearance(id)}>
              {name}
            </button>
          ))}
        </div>
      </div>

      <InstallApp />

      <h2>방</h2>
      <div className="card rooms">
        <ul className="plain">
          {rooms.map((room) => (
            <li key={room.id}>
              <span>
                {room.name} <span className="muted code">{room.inviteCode}</span>
              </span>
              <button
                type="button"
                className="text"
                disabled={busy}
                aria-label={`${room.name} 나가기`}
                onClick={() => {
                  if (confirm(`${room.name}에서 나갈까요? 내 캐릭터와 체크는 그대로 남아요.`)) {
                    void save('DELETE', 'room', { id: room.id })
                  }
                }}
              >
                나가기
              </button>
            </li>
          ))}
        </ul>
        <form className="search" onSubmit={enterRoom}>
          <label>
            초대 코드로 방 추가
            <input name="code" maxLength={20} autoCapitalize="characters" autoComplete="off" required />
          </label>
          <button className="secondary" disabled={busy}>
            추가
          </button>
        </form>
      </div>

      <h2>닉네임</h2>
      <form className="card form" onSubmit={rename}>
        <div className="search">
          <label>
            로그인할 때도 이 닉네임을 써요
            <input
              key={me.nickname}
              name="nickname"
              defaultValue={me.nickname}
              maxLength={12}
              autoComplete="off"
              required
            />
          </label>
          <button className="secondary" disabled={busy}>
            변경
          </button>
        </div>
        {renamed && <p role="status">바꿨어요. 다음 로그인부터 새 닉네임을 입력하세요.</p>}
      </form>

      <button type="button" className="text" disabled={busy} onClick={() => save('DELETE', 'session')}>
        로그아웃
      </button>
    </main>
  )
}

interface CardProps {
  character: Character
  /** 골드 캐릭터 지정 상태. 한 계정에 6개 이하면 고를 필요가 없어 null */
  goldPick: { on: boolean; full: boolean } | null
  /** 부계정 캐릭터인지 */
  alt: boolean
  busy: boolean
  save: Mutate
}

function CharacterCard({ character, goldPick, alt, busy, save }: CardProps) {
  const { id, name, job, itemLevel, combatPower, raids, raidLevels, tasks } = character
  const pickedRaids = RAIDS.filter((raid) => raids.includes(raid.id))

  const saveLevel = (raidId: RaidId, level: string) => {
    const { [raidId]: _, ...others } = raidLevels
    void save('PATCH', 'character', { id, raidLevels: level ? { ...others, [raidId]: level } : others })
  }

  const savePower = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void save('PATCH', 'character', { id, combatPower: Number(new FormData(event.currentTarget).get('power') || 0) })
  }

  return (
    <details className="card">
      <summary>
        <span>
          <strong>{name}</strong>
          {alt && <span className="alt-tag">부계정</span>}
          {itemLevel !== null && <span className="muted"> Lv.{itemLevel.toLocaleString('ko-KR')}</span>}
        </span>
        <span className="muted">
          {pickedRaids.length > 0
            ? pickedRaids.map((raid) => `${raid.short} ${LEVEL_NAMES[levelOf(character, raid)]}`).join(', ')
            : '레이드를 골라 주세요'}
        </span>
      </summary>
      <div className="chips-card">
        <p className="muted">이번 주 레이드 (최대 {MAX_RAIDS}개) · 난이도 괄호는 최소 전투력</p>
        <Chips
          label={`${name} 레이드`}
          items={RAIDS}
          selected={raids}
          disabled={busy}
          max={MAX_RAIDS}
          onFlip={(raid) => save('PATCH', 'character', { id, raids: flip(raids, raid) })}
        />
        {pickedRaids.length > 0 && (
          <div className="form-row levels">
            {pickedRaids.map((raid) => (
              <label key={raid.id}>
                {raid.name} 난이도
                <select
                  value={raidLevels[raid.id] ?? ''}
                  disabled={busy}
                  onChange={(event) => saveLevel(raid.id, event.target.value)}
                >
                  <option value="">자동 ({LEVEL_NAMES[autoLevel(raid, combatPower)]})</option>
                  {raid.levels.map((level) => (
                    <option key={level.id} value={level.id}>
                      {LEVEL_NAMES[level.id]} ({level.minPower.toLocaleString('ko-KR')})
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}
        {goldPick && (
          <>
            <p className="muted">골드 ({MAX_GOLD_CHARACTERS}캐릭까지 지정, 나머지는 전부 귀속)</p>
            <div className="chips">
              <button
                type="button"
                aria-pressed={goldPick.on}
                disabled={busy || (!goldPick.on && goldPick.full)}
                onClick={() => void save('PATCH', 'character', { id, boundGold: goldPick.on })}
              >
                골드 캐릭터
              </button>
            </div>
          </>
        )}
        <p className="muted">표시할 숙제</p>
        <Chips
          label={`${name} 숙제`}
          items={CHARACTER_TASKS}
          selected={tasks}
          disabled={busy}
          onFlip={(task) => save('PATCH', 'character', { id, tasks: flip(tasks, task) })}
        />
        <details>
          <summary className="muted">더 보기</summary>
          <p className="muted">부계정은 골드 캐릭터 수를 본계정과 따로 세요</p>
          <div className="chips alt-pick">
            <button
              type="button"
              aria-pressed={alt}
              disabled={busy}
              onClick={() => void save('PATCH', 'character', { id, alt: !alt })}
            >
              부계정 캐릭터
            </button>
          </div>
          <form className="power" onSubmit={savePower}>
            <label>
              전투력{job && ` · ${job}`}
              <input
                key={combatPower}
                name="power"
                type="number"
                min={0}
                max={1000000}
                step="any"
                inputMode="decimal"
                defaultValue={combatPower}
              />
            </label>
            <button className="secondary" disabled={busy}>
              저장
            </button>
            <button
              type="button"
              className="text danger"
              disabled={busy}
              onClick={() => {
                if (confirm(`${name} 캐릭터를 삭제할까요? 체크 기록도 함께 지워져요.`)) {
                  void save('DELETE', 'character', { id })
                }
              }}
            >
              삭제
            </button>
          </form>
        </details>
      </div>
    </details>
  )
}

interface ChipsProps {
  label: string
  items: Task[]
  selected: string[]
  disabled: boolean
  max?: number
  onFlip: (id: string) => void
}

function Chips({ label, items, selected, disabled, max = Infinity, onFlip }: ChipsProps) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {items.map((item) => {
        const on = selected.includes(item.id)
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={on}
            disabled={disabled || (!on && selected.length >= max)}
            onClick={() => onFlip(item.id)}
          >
            {item.name}
          </button>
        )
      })}
    </div>
  )
}
