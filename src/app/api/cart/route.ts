import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { db } from '@/lib/db'
import { getSessionUser, TOKEN_COOKIE, CART_COOKIE, cartCookieOptions } from '@/lib/auth'
import { readCartToken, findCart, cartSummary } from '@/lib/cart'

const EMPTY_CART = { items: [], subtotal: 0, mrpTotal: 0, count: 0, freeShippingAbove: 999, flatShipping: 149 }

async function respondCart(tokenOverride?: string) {
  const user = await getSessionUser()
  const token = tokenOverride ?? (await readCartToken())
  if (!user && !token) return EMPTY_CART
  const cart = await findCart(user?.id ?? null, token)
  if (!cart) return EMPTY_CART
  return cartSummary(cart.items.filter((i: any) => i.product?.isActive))
}

export async function GET(req: NextRequest) {
  // Fast path: if guest has neither session nor cart cookie, skip all DB queries
  if (!req.cookies.get(TOKEN_COOKIE)?.value && !req.cookies.get(CART_COOKIE)?.value) {
    return NextResponse.json({ summary: EMPTY_CART })
  }
  return NextResponse.json({ summary: await respondCart() })
}

// POST — add to cart
export async function POST(req: NextRequest) {
  try {
    const { productId, size, qty } = await req.json()
    if (!productId) return NextResponse.json({ error: 'Product required.' }, { status: 400 })
    const product = await db.product.findUnique({ where: { id: productId } })
    if (!product || !product.isActive) return NextResponse.json({ error: 'Product unavailable.' }, { status: 404 })
    const quantity = Math.max(1, Math.min(10, parseInt(qty) || 1))
    if (product.stock <= 0) return NextResponse.json({ error: 'Out of stock.' }, { status: 409 })

    const user = await getSessionUser()
    let cart
    if (user) {
      cart = await db.cart.findUnique({ where: { userId: user.id } })
      if (!cart) cart = await db.cart.create({ data: { userId: user.id, token: `u-${user.id}` } })
    } else {
      let token = req.cookies.get(CART_COOKIE)?.value
      const isNewToken = !token
      if (!token) token = randomUUID()
      cart = await db.cart.findUnique({ where: { token } })
      if (!cart) cart = await db.cart.create({ data: { token } })

      const existing = await db.cartItem.findFirst({ where: { cartId: cart.id, productId, size: size ?? null } })
      if (existing) {
        await db.cartItem.update({ where: { id: existing.id }, data: { qty: Math.min(10, existing.qty + quantity) } })
      } else {
        await db.cartItem.create({ data: { cartId: cart.id, productId, size: size ?? null, qty: quantity } })
      }
      const res = NextResponse.json({ summary: await respondCart(token), added: true })
      if (isNewToken) res.cookies.set(CART_COOKIE, token, cartCookieOptions)
      return res
    }

    const existing = await db.cartItem.findFirst({ where: { cartId: cart.id, productId, size: size ?? null } })
    if (existing) {
      await db.cartItem.update({ where: { id: existing.id }, data: { qty: Math.min(10, existing.qty + quantity) } })
    } else {
      await db.cartItem.create({ data: { cartId: cart.id, productId, size: size ?? null, qty: quantity } })
    }

    const res = NextResponse.json({ summary: await respondCart(), added: true })
    return res
  } catch (e) {
    console.error('cart add error', e)
    return NextResponse.json({ error: 'Could not add to cart.' }, { status: 500 })
  }
}

// PATCH — update quantity { itemId, qty }
export async function PATCH(req: NextRequest) {
  try {
    const { itemId, qty } = await req.json()
    const user = await getSessionUser()
    const token = await readCartToken()
    const cart = await findCart(user?.id ?? null, token)
    if (!cart) return NextResponse.json({ error: 'Cart not found.' }, { status: 404 })
    const item = cart.items.find((i: any) => i.id === itemId)
    if (!item) return NextResponse.json({ error: 'Item not in your cart.' }, { status: 404 })
    if (qty <= 0) await db.cartItem.delete({ where: { id: itemId } })
    else await db.cartItem.update({ where: { id: itemId }, data: { qty: Math.min(10, qty) } })
    return NextResponse.json({ summary: await respondCart() })
  } catch {
    return NextResponse.json({ error: 'Could not update cart.' }, { status: 500 })
  }
}

// DELETE — ?itemId=... or ?all=true
export async function DELETE(req: NextRequest) {
  const user = await getSessionUser()
  const token = await readCartToken()
  const cart = await findCart(user?.id ?? null, token)
  if (cart) {
    const itemId = req.nextUrl.searchParams.get('itemId')
    const all = req.nextUrl.searchParams.get('all')
    if (all) await db.cartItem.deleteMany({ where: { cartId: cart.id } })
    else if (itemId) await db.cartItem.deleteMany({ where: { cartId: cart.id, id: itemId } })
  }
  return NextResponse.json({ summary: await respondCart() })
}
