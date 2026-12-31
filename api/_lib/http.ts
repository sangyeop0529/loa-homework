export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

type Handler = (request: Request) => Promise<Response>

export const json = (data: unknown, headers: Record<string, string> = {}) =>
  Response.json(data, { headers: { 'cache-control': 'no-store', ...headers } })

/** 에러를 { error } JSON 응답으로 바꾼다. 예상 못 한 에러의 내용은 서버 로그에만 남긴다. */
export const route =
  (handler: Handler): Handler =>
  async (request) => {
    try {
      return await handler(request)
    } catch (error) {
      const known = error instanceof HttpError
      if (!known) console.error(error)
      return Response.json(
        { error: known ? error.message : '서버에서 문제가 생겼어요. 잠시 후 다시 시도해 주세요.' },
        { status: known ? error.status : 500, headers: { 'cache-control': 'no-store' } },
      )
    }
  }

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  // 다른 사이트의 폼으로는 application/json을 보낼 수 없어 위조 요청도 함께 걸러진다
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new HttpError(415, '잘못된 요청이에요.')
  }
  const body: unknown = await request.json().catch(() => null)
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, '잘못된 요청이에요.')
  }
  return body as Record<string, unknown>
}

export function readText(value: unknown, label: string, max: number, min = 1): string {
  const text = typeof value === 'string' ? value.trim().normalize('NFC') : ''
  if (text.length < min || text.length > max) {
    throw new HttpError(400, `${label}: ${min}~${max}자로 입력해 주세요.`)
  }
  return text
}

export function readId(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value)) {
    throw new HttpError(400, '잘못된 요청이에요.')
  }
  return value
}

/** 허용된 id만 담긴 목록인지 확인하고 중복을 없앤다 */
export function readIds(value: unknown, allowed: { id: string }[], max = allowed.length): string[] {
  const ids = Array.isArray(value) ? [...new Set(value)] : null
  if (!ids || ids.length > max || !ids.every((id) => allowed.some((item) => item.id === id))) {
    throw new HttpError(400, '잘못된 요청이에요.')
  }
  return ids
}
