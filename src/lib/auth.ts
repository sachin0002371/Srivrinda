import { createHmac, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import type { SessionUser } from '@/lib/types'

const SECRET = process.env.AUTH_SECRET || 'srivrinda_dev_secret'
export const TOKEN_COOKIE = 'sv_token'
export const CART_COOKIE = 'sv_cart'
const MAX_AGE = 60 * 60 * 24 * 30 // 30 days

// ---------- tiny JWT (HS256) ----------
const b64u = (s: string) => Buffer.from(s).toString('base64url')
const b64uJson = (o: object) => b64u(JSON.stringify(o))

function sign(data: string) {
  return createHmac('sha256', SECRET).update(data).digest('base64url')
}

export function createToken(payload: { sub: string; role: string; permissions: string[] }) {
  const header = b64uJson({ alg: 'HS256', typ: 'JWT' })
  const body = b64uJson({ ...payload, iat: Date.now(), exp: Date.now() + MAX_AGE * 1000 })
  return `${header}.${body}.${sign(`${header}.${body}`)}`
}

export function verifyToken(token: string): { sub: string; role: string; permissions: string[] } | null {
  try {
    const [header, body, sig] = token.split('.')
    if (!header || !body || !sig) return null
    const expected = sign(`${header}.${body}`)
    const a = Buffer.from(sig)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString())
    if (!payload.sub || payload.exp < Date.now()) return null
    return { sub: payload.sub, role: payload.role, permissions: payload.permissions || [] }
  } catch {
    return null
  }
}

// ---------- session access ----------
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies()
  const token = store.get(TOKEN_COOKIE)?.value
  if (!token) return null
  const claims = verifyToken(token)
  if (!claims) return null
  const user = await db.user.findUnique({
    where: { id: claims.sub },
    select: { id: true, name: true, email: true, phone: true, role: true, permissions: true },
  })
  if (!user || user.role !== claims.role) return null
  return {
    ...user,
    role: user.role as 'ADMIN' | 'CUSTOMER',
    permissions: user.permissions ? user.permissions.split(',').filter(Boolean) : [],
  }
}

// ---------- permissions ----------
export function hasPerm(user: SessionUser | null, perm: string): boolean {
  if (!user || user.role !== 'ADMIN') return false
  return user.permissions.includes('full') || user.permissions.includes(perm)
}

export function isAdmin(user: SessionUser | null): boolean {
  return !!user && user.role === 'ADMIN'
}

// ---------- cookie helpers (route handlers) ----------
export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  maxAge: MAX_AGE,
  path: '/',
}

export const cartCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  maxAge: 60 * 60 * 24 * 90,
  path: '/',
}
