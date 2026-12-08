import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { createToken, sessionCookieOptions, TOKEN_COOKIE, CART_COOKIE } from '@/lib/auth'
import { mergeGuestCartIntoUser } from '@/lib/cart'

export async function POST(req: NextRequest) {
  try {
    const { name, email, password, phone } = await req.json()
    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email and password are required.' }, { status: 400 })
    }
    if (String(password).length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 })
    }
    const normalized = String(email).toLowerCase().trim()
    const exists = await db.user.findUnique({ where: { email: normalized } })
    if (exists) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 })
    }
    const user = await db.user.create({
      data: {
        name: String(name).trim(),
        email: normalized,
        phone: phone ? String(phone).trim() : null,
        passwordHash: bcrypt.hashSync(String(password), 10),
        role: 'CUSTOMER',
      },
    })

    const guestToken = req.cookies.get(CART_COOKIE)?.value
    await mergeGuestCartIntoUser(user.id, guestToken ?? null)

    const token = createToken({ sub: user.id, role: user.role, permissions: [] })
    const res = NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, permissions: [] },
    })
    res.cookies.set(TOKEN_COOKIE, token, sessionCookieOptions)
    if (guestToken) res.cookies.set(CART_COOKIE, '', { ...sessionCookieOptions, maxAge: 0 })
    return res
  } catch (e) {
    console.error('register error', e)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
