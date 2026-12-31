export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

export async function api<T = unknown>(method: string, path: string, body?: object): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, '인터넷 연결을 확인해 주세요.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    throw new ApiError(response.status, data?.error ?? '서버에 연결하지 못했어요.')
  }
  return data as T
}

export const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : '문제가 생겼어요. 다시 시도해 주세요.'
