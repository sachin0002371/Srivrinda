import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { createToken, sessionCookieOptions, TOKEN_COOKIE, CART_COOKIE } from '@/lib/auth'
import { mergeGuestCartIntoUser } from '@/lib/cart'

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 })
    }
    const user = await db.user.findUnique({ where: { email: String(email).toLowerCase().trim() } })
    if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 })
    }

    // fold guest cart into user cart
    const guestToken = req.cookies.get(CART_COOKIE)?.value
    await mergeGuestCartIntoUser(user.id, guestToken ?? null)

    const token = createToken({
      sub: user.id,
      role: user.role,
      permissions: user.permissions ? user.permissions.split(',').filter(Boolean) : [],
    })
    const res = NextResponse.json({
      user: {
        id: user.id, name: user.name, email: user.email, phone: user.phone,
        role: user.role, permissions: user.permissions.split(',').filter(Boolean),
      },
    })
    res.cookies.set(TOKEN_COOKIE, token, sessionCookieOptions)
    if (guestToken) res.cookies.set(CART_COOKIE, '', { ...sessionCookieOptions, maxAge: 0 })
    return res
  } catch (e) {
    console.error('login error', e)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
