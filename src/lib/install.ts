import { useSyncExternalStore } from 'react'

/** 안드로이드·PC 크롬이 설치할 수 있을 때 보내는 이벤트 (표준 타입에 없어 직접 적는다) */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
}

let promptEvent: InstallPromptEvent | null = null
const listeners = new Set<() => void>()

function setPrompt(event: InstallPromptEvent | null) {
  promptEvent = event
  listeners.forEach((listener) => listener())
}

// 화면이 그려지기 전에 올 수 있어서 파일을 불러올 때 바로 듣기 시작한다
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  setPrompt(event as InstallPromptEvent)
})
window.addEventListener('appinstalled', () => setPrompt(null))

/**
 * prompt: 버튼으로 설치 / inApp: 다른 브라우저로 열어야 함
 * ios, android: 브라우저 메뉴에서 직접 설치 / none: 이미 설치했거나 해당 없음
 */
export type InstallWay = 'prompt' | 'inApp' | 'ios' | 'android' | 'none'

function currentWay(): InstallWay {
  const iosStandalone = 'standalone' in navigator && navigator.standalone === true
  if (iosStandalone || matchMedia('(display-mode: standalone)').matches) return 'none'
  const agent = navigator.userAgent
  if (/KAKAOTALK|NAVER\(inapp|Instagram|Line\//i.test(agent)) return 'inApp'
  if (promptEvent) return 'prompt'
  // 아이패드는 자신을 맥이라고 알리므로 터치 여부로 구분한다
  if (/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) return 'ios'
  return /Android/.test(agent) ? 'android' : 'none'
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useInstallWay = () => useSyncExternalStore(subscribe, currentWay)

export async function install() {
  const event = promptEvent
  if (!event) return
  await event.prompt()
  setPrompt(null) // 이벤트는 한 번만 쓸 수 있다
}
