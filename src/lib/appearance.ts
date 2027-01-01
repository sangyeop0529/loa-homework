import { useSyncExternalStore } from 'react'

/** 화면 밝기 설정. 이 기기에만 저장한다 */
export type Appearance = 'dark' | 'light' | 'auto'

const KEY = 'appearance'
const system = matchMedia('(prefers-color-scheme: light)')
const listeners = new Set<() => void>()
let current = read()

function read(): Appearance {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'light' || saved === 'auto' ? saved : 'dark'
  } catch {
    return 'dark'
  }
}

/** 색은 App.css의 :root와 [data-theme='light']에 있다 */
function apply() {
  const light = current === 'light' || (current === 'auto' && system.matches)
  document.documentElement.dataset.theme = light ? 'light' : 'dark'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f2f3f7' : '#12141a')
}

export function setAppearance(next: Appearance) {
  current = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // 저장할 수 없는 브라우저에서는 이번에만 바뀐다
  }
  apply()
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useAppearance = () => useSyncExternalStore(subscribe, () => current)

system.addEventListener('change', apply)
apply()
