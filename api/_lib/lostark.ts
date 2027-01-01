/** 로스트아크 Open API 호출. 분당 100회 제한이 있다. */
import { HttpError } from './http.js'

declare const process: { env: Record<string, string | undefined> }

const BASE = 'https://developer-lostark.game.onstove.com'

interface CharacterInfo {
  ServerName: string
  CharacterName: string
  CharacterClassName: string
  /** "1,740.00" 형식 */
  ItemAvgLevel?: string | null
  /** "3,000.12" 형식. 없을 수 있다 */
  CombatPower?: string | null
}

interface NoticeInfo {
  Title: string
  /** "2026-12-31T10:00:00" 형식의 한국 시간 */
  Date: string
  Link: string
  /** 공지, 점검, 상점, 이벤트 */
  Type?: string | null
}

async function get<T>(path: string): Promise<T | null> {
  const key = process.env.LOSTARK_API_KEY?.trim().replace(/^bearer\s+/i, '')
  if (!key) throw new HttpError(500, 'LOSTARK_API_KEY가 설정되지 않았어요.')
  let response: Response
  try {
    response = await fetch(BASE + path, {
      headers: { accept: 'application/json', authorization: `bearer ${key}` },
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    throw new HttpError(502, '로스트아크 서버가 응답하지 않아요. 잠시 후 다시 시도해 주세요.')
  }
  if (response.status === 404) return null
  if (response.status === 401 || response.status === 403) {
    throw new HttpError(502, '로스트아크 API 키가 올바르지 않아요.')
  }
  if (response.status === 429) throw new HttpError(429, '요청이 많아요. 1분 뒤에 다시 시도해 주세요.')
  if (response.status === 503) throw new HttpError(503, '로스트아크 점검 중이에요.')
  if (!response.ok) throw new HttpError(502, `로스트아크 서버 오류예요. (${response.status})`)
  return (await response.json().catch(() => null)) as T | null
}

export function toNumber(text: string | null | undefined): number | null {
  if (!text) return null
  const value = Number(text.replace(/,/g, ''))
  return Number.isFinite(value) ? value : null
}

/** 같은 원정대의 캐릭터 목록. 없는 캐릭터면 빈 배열 */
export async function fetchSiblings(name: string): Promise<CharacterInfo[]> {
  const list = await get<CharacterInfo[]>(`/characters/${encodeURIComponent(name)}/siblings`)
  return Array.isArray(list) ? list : []
}

export async function fetchNotices(): Promise<NoticeInfo[]> {
  const list = await get<NoticeInfo[]>('/news/notices')
  return Array.isArray(list) ? list : []
}

export const fetchProfile = (name: string) =>
  get<CharacterInfo>(`/armories/characters/${encodeURIComponent(name)}/profiles`)
