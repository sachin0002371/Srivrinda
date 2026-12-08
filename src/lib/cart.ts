import { randomUUID } from 'crypto'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { CART_COOKIE } from '@/lib/auth'
import { FREE_SHIPPING_ABOVE, FLAT_SHIPPING } from '@/lib/constants'
import { serializeProduct, type CartSummary } from '@/lib/types'

export async function readCartToken(): Promise<string | null> {
  const store = await cookies()
  return store.get(CART_COOKIE)?.value ?? null
}

export async function getOrCreateCartToken(): Promise<string> {
  const store = await cookies()
  const existing = store.get(CART_COOKIE)?.value
  if (existing) return existing
  return randomUUID() // caller must set the cookie on its response
}

export async function findCart(userId: string | null, token: string | null) {
  if (userId) {
    return db.cart.findUnique({ where: { userId }, include: { items: { include: { product: { include: { category: true } } } } } })
  }
  if (token) {
    return db.cart.findUnique({ where: { token }, include: { items: { include: { product: { include: { category: true } } } } } })
  }
  return null
}

/** Guest cart merge on login: guest items folded into user cart, guest cart removed. */
export async function mergeGuestCartIntoUser(userId: string, guestToken: string | null) {
  if (!guestToken) return
  const guestCart = await db.cart.findUnique({ where: { token: guestToken }, include: { items: true } })
  if (!guestCart || guestCart.items.length === 0) {
    if (guestCart) await db.cart.delete({ where: { id: guestCart.id } }).catch(() => {})
    return
  }
  const userCart = await db.cart.findUnique({ where: { userId } }).catch(() => null)
  let cartId: string
  if (!userCart) {
    const created = await db.cart.create({ data: { userId, token: `u-${userId}` } })
    cartId = created.id
  } else {
    cartId = userCart.id
  }
  for (const item of guestCart.items) {
    const existing = await db.cartItem.findFirst({ where: { cartId, productId: item.productId, size: item.size } })
    if (existing) {
      await db.cartItem.update({ where: { id: existing.id }, data: { qty: existing.qty + item.qty } })
    } else {
      await db.cartItem.create({ data: { cartId, productId: item.productId, size: item.size, qty: item.qty } })
    }
  }
  await db.cart.delete({ where: { id: guestCart.id } }).catch(() => {})
}

export function cartSummary(items: any[]): CartSummary {
  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0)
  const mrpTotal = items.reduce((s, i) => s + i.product.mrp * i.qty, 0)
  return {
    items: items.map(i => ({
      id: i.id,
      productId: i.productId,
      size: i.size,
      qty: i.qty,
      product: serializeProduct(i.product, i.product.category),
    })),
    subtotal,
    mrpTotal,
    count: items.reduce((s, i) => s + i.qty, 0),
    freeShippingAbove: FREE_SHIPPING_ABOVE,
    flatShipping: FLAT_SHIPPING,
  }
}

export function shippingFeeFor(subtotalAfterDiscount: number): number {
  return subtotalAfterDiscount >= FREE_SHIPPING_ABOVE ? 0 : FLAT_SHIPPING
}

export function genOrderNumber(): string {
  const t = Date.now().toString(36).toUpperCase().slice(-6)
  const r = Math.floor(Math.random() * 900 + 100)
  return `SRV-${t}${r}`
}
