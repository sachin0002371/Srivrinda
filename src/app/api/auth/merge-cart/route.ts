import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { readCartToken, findCart, cartSummary } from '@/lib/cart'

// POST /api/auth/merge-cart — fold guest cart into logged-in cart after client-side login
export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 })
  const token = await readCartToken()
  const cart = await findCart(user.id, token)
  return NextResponse.json({ summary: cart ? cartSummary(cart.items.filter((i: any) => i.product?.isActive)) : null })
}
