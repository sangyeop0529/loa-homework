/** Supabase Data API(PostgREST) 호출. 비밀 키를 쓰므로 서버에서만 불러야 한다. */
import { HttpError } from './http.js'

declare const process: { env: Record<string, string | undefined> }

export interface MemberRow {
  id: string
  nickname: string
  pin_hash: string | null
  roster_tasks: string[]
  hidden_members: string[]
  character_order?: string[]
}

export class DbError extends Error {
  constructor(
    public code: string | undefined,
    message: string,
  ) {
    super(message)
  }
}

export const eq = (value: string) => `eq.${value}`
export const oneOf = (values: string[]) => `in.(${values.map((value) => `"${value}"`).join(',')})`

async function call(method: string, path: string, query: Record<string, string>, body?: unknown, prefer?: string) {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '')
  const key = process.env.SUPABASE_SECRET_KEY?.trim()
  if (!url || !key) {
    throw new HttpError(500, 'SUPABASE_URL과 SUPABASE_SECRET_KEY가 설정되지 않았어요.')
  }
  // 새 형식(sb_secret_) 키는 JWT가 아니라서 Authorization 없이 apikey로만 보낸다
  const headers: Record<string, string> = { apikey: key, 'content-type': 'application/json' }
  if (prefer) headers.prefer = prefer

  const search = new URLSearchParams(query).toString()
  const response = await fetch(`${url}/rest/v1/${path}${search ? `?${search}` : ''}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  if (!response.ok) {
    let code: string | undefined
    try {
      code = (JSON.parse(text) as { code?: string }).code
    } catch {
      // JSON이 아닌 에러 응답
    }
    throw new DbError(code, `DB ${method} ${path} ${response.status}: ${text.slice(0, 300)}`)
  }
  return text ? JSON.parse(text) : null
}

/** Supabase가 한 번에 돌려주는 최대 행 수 */
const PAGE = 1000

export const db = {
  select: <T>(table: string, query: Record<string, string>): Promise<T[]> => call('GET', table, query),
  /** 1000행이 넘어도 모두 읽는다. 순서가 바뀌지 않도록 query에 고유한 order가 필요하다 */
  selectAll: async <T>(table: string, query: Record<string, string> & { order: string }): Promise<T[]> => {
    const rows: T[] = []
    for (;;) {
      const page: T[] = await call('GET', table, { ...query, limit: String(PAGE), offset: String(rows.length) })
      rows.push(...page)
      if (page.length < PAGE) return rows
    }
  },
  insert: async <T>(table: string, row: object): Promise<T> =>
    (await call('POST', table, {}, row, 'return=representation'))[0],
  upsert: (table: string, row: object, onConflict: string): Promise<void> =>
    call('POST', table, { on_conflict: onConflict }, row, 'resolution=merge-duplicates,return=minimal'),
  /** 바뀐 행을 돌려준다 */
  update: <T>(table: string, query: Record<string, string>, row: object): Promise<T[]> =>
    call('PATCH', table, query, row, 'return=representation'),
  remove: <T>(table: string, query: Record<string, string>): Promise<T[]> =>
    call('DELETE', table, query, undefined, 'return=representation'),
  rpc: <T>(name: string, args: object): Promise<T> => call('POST', `rpc/${name}`, {}, args),
}
