import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Character } from '../types'

/** 한 줄의 높이. App.css의 .reorder li와 같아야 한다 */
const ROW = 48
/** 화면 위아래 끝에서 이만큼 가까워지면 화면을 민다 */
const EDGE = 96

interface Props {
  characters: Character[]
  onChange: (ids: string[]) => void
}

/** 손잡이를 끌거나 위아래 화살표 키로 순서를 바꾼다 */
export default function ReorderList({ characters, onChange }: Props) {
  const [items, setItems] = useState(characters)
  const [dragId, setDragId] = useState<string | null>(null)
  const list = useRef<HTMLUListElement>(null)

  const moveTo = (id: string, to: number) => {
    const from = items.findIndex((item) => item.id === id)
    const target = Math.max(0, Math.min(items.length - 1, to))
    if (from === target) return items
    const next = [...items]
    next.splice(target, 0, ...next.splice(from, 1))
    setItems(next)
    return next
  }
  const save = (next: Character[]) => onChange(next.map((item) => item.id))

  const start = (event: PointerEvent, id: string) => {
    if (event.button !== 0) return
    // 줄이 움직여도 끌기가 끊기지 않게 목록이 손가락을 따라간다
    list.current?.setPointerCapture(event.pointerId)
    setDragId(id)
  }
  const drag = (event: PointerEvent) => {
    if (!dragId || !list.current) return
    if (event.clientY < EDGE) window.scrollBy(0, -12)
    else if (event.clientY > window.innerHeight - EDGE) window.scrollBy(0, 12)
    moveTo(dragId, Math.floor((event.clientY - list.current.getBoundingClientRect().top) / ROW))
  }
  const end = () => {
    if (!dragId) return
    setDragId(null)
    save(items)
  }
  const press = (event: KeyboardEvent<HTMLButtonElement>, id: string, index: number) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
    if (!step) return
    event.preventDefault()
    save(moveTo(id, index + step))
    const handle = event.currentTarget
    requestAnimationFrame(() => handle.focus())
  }

  return (
    <ul ref={list} className="card plain reorder" onPointerMove={drag} onPointerUp={end} onPointerCancel={end}>
      {items.map(({ id, name, combatPower }, index) => (
        <li key={id} className={dragId === id ? 'dragging' : undefined}>
          <button
            type="button"
            className="handle"
            aria-label={`${name} 순서 ${index + 1}번째, 위아래 화살표로 이동`}
            onPointerDown={(event) => start(event, id)}
            onKeyDown={(event) => press(event, id, index)}
          >
            ≡
          </button>
          <strong>{name}</strong>
          <span className="muted">{Math.floor(combatPower).toLocaleString('ko-KR')}</span>
        </li>
      ))}
    </ul>
  )
}
