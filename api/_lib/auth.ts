import { db, eq, type MemberRow } from './db.js'
import { HttpError } from './http.js'

const COOKIE = 'loa_session'
const SESSION_DAYS = 180
const PIN_ITERATIONS = 200_000

const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
const fromHex = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (pair) => parseInt(pair, 16))
const randomHex = (length: number) => toHex(crypto.getRandomValues(new Uint8Array(length)))
const sha256 = async (text: string) =>
  toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))))

async function derivePin(pin: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: PIN_ITERATIONS },
    key,
    256,
  )
  return toHex(new Uint8Array(bits))
}

export async function hashPin(pin: string) {
  const salt = randomHex(16)
  return `${salt}:${await derivePin(pin, salt)}`
}

export async function verifyPin(pin: string, stored: string) {
  const [salt, expected] = stored.split(':')
  const actual = await derivePin(pin, salt)
  let diff = actual.length ^ expected.length
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}

function cookie(request: Request, value: string, maxAge: number) {
  const https = (request.headers.get('x-forwarded-proto') ?? new URL(request.url).protocol).startsWith('https')
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${https ? '; Secure' : ''}`
}

const readToken = (request: Request) =>
  request.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})(?:;|$)`))?.[1]

/** 로그인 처리. DB에는 토큰의 해시만 남긴다. */
export async function startSession(request: Request, memberId: string) {
  const token = randomHex(32)
  await db.insert('sessions', {
    token_hash: await sha256(token),
    member_id: memberId,
    expires_at: new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString(),
  })
  return cookie(request, token, SESSION_DAYS * 86_400)
}

export async function endSession(request: Request) {
  const token = readToken(request)
  if (token) await db.remove('sessions', { token_hash: eq(await sha256(token)) })
  return cookie(request, '', 0)
}

export async function requireMember(request: Request): Promise<MemberRow> {
  const token = readToken(request)
  if (token) {
    const [session] = await db.select<{ member_id: string }>('sessions', {
      select: 'member_id',
      token_hash: eq(await sha256(token)),
      expires_at: `gt.${new Date().toISOString()}`,
    })
    if (session) {
      const [member] = await db.select<MemberRow>('members', { select: '*', id: eq(session.member_id) })
      if (member) return member
    }
  }
  throw new HttpError(401, '다시 입장해 주세요.')
}
