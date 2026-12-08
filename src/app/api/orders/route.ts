import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'
import { readCartToken, findCart, genOrderNumber, shippingFeeFor } from '@/lib/cart'
import { serializeOrder } from '@/lib/types'
import { createRazorpayOrder, razorpayConfigured, razorpayKeyId } from '@/lib/razorpay'

// GET — user's orders
export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    include: { items: true },
  })
  return NextResponse.json({ orders: orders.map(o => serializeOrder(o, true, false)) })
}

// POST — create order from cart
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { addressId, shippingAddress, paymentMethod, couponCode, email } = body

    // resolve address
    let addr: { fullName: string; phone: string; line1: string; line2: string | null; city: string; state: string; pincode: string } | null = null
    const user = await getSessionUser()
    if (addressId && user) {
      const a = await db.address.findFirst({ where: { id: addressId, userId: user.id } })
      if (!a) return NextResponse.json({ error: 'Delivery address not found.' }, { status: 400 })
      addr = { fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2, city: a.city, state: a.state, pincode: a.pincode }
    } else if (shippingAddress) {
      const s = shippingAddress
      if (!s.fullName || !s.phone || !s.line1 || !s.city || !s.state || !s.pincode) {
        return NextResponse.json({ error: 'Please complete the delivery address.' }, { status: 400 })
      }
      if (!/^\d{6}$/.test(String(s.pincode))) {
        return NextResponse.json({ error: 'PIN code must be 6 digits.' }, { status: 400 })
      }
      addr = { fullName: s.fullName, phone: s.phone, line1: s.line1, line2: s.line2 || null, city: s.city, state: s.state, pincode: s.pincode }
    } else {
      return NextResponse.json({ error: 'Delivery address is required.' }, { status: 400 })
    }

    // cart
    const token = await readCartToken()
    const cart = await findCart(user?.id ?? null, token)
    const items = (cart?.items ?? []).filter((i: any) => i.product?.isActive)
    if (!cart || items.length === 0) {
      return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 })
    }

    // stock check
    for (const i of items) {
      if (i.qty > i.product.stock) {
        return NextResponse.json({ error: `Only ${i.product.stock} left of "${i.product.name}".` }, { status: 409 })
      }
    }

    const method = paymentMethod === 'COD' ? 'COD' : 'RAZORPAY'
    const contactEmail = (email || user?.email || '').toLowerCase().trim()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contactEmail)) {
      return NextResponse.json({ error: 'A valid email is required for order updates.' }, { status: 400 })
    }

    // totals
    const subtotal = items.reduce((s: number, i: any) => s + i.product.price * i.qty, 0)
    let discount = 0
    let appliedCoupon: string | null = null
    if (couponCode) {
      const coupon = await db.coupon.findUnique({ where: { code: String(couponCode).toUpperCase().trim() } })
      if (coupon && coupon.active && (!coupon.expiresAt || coupon.expiresAt > new Date())
        && (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit) && subtotal >= coupon.minAmount) {
        appliedCoupon = coupon.code
        discount = coupon.type === 'PERCENT'
          ? Math.min(Math.round(subtotal * coupon.value / 100), coupon.maxDiscount ?? Infinity)
          : Math.min(coupon.value, subtotal)
      }
    }
    const shippingFee = shippingFeeFor(subtotal - discount)
    const total = subtotal - discount + shippingFee

    // unique order number
    let orderNumber = genOrderNumber()
    for (let i = 0; i < 5; i++) {
      const exists = await db.order.findUnique({ where: { orderNumber } })
      if (!exists) break
      orderNumber = genOrderNumber()
    }

    const isCOD = method === 'COD'

    // create order
    const order = await db.order.create({
      data: {
        orderNumber,
        userId: user?.id ?? null,
        customerName: addr.fullName,
        email: contactEmail,
        phone: addr.phone,
        shippingAddress: JSON.stringify(addr),
        paymentMethod: method,
        paymentStatus: 'PENDING',
        status: isCOD ? 'CONFIRMED' : 'PENDING',
        subtotal, discount, shippingFee, total,
        couponCode: appliedCoupon,
        items: {
          create: items.map((i: any) => ({
            productId: i.productId, name: i.product.name, slug: i.product.slug,
            image: JSON.parse(i.product.images || '[]')[0] || '', size: i.size, price: i.product.price, qty: i.qty,
          })),
        },
        events: {
          create: [
            { status: 'PENDING', note: 'Order placed' },
            ...(isCOD ? [{ status: 'CONFIRMED', note: 'Order confirmed · Cash on Delivery' }] : []),
          ],
        },
      },
      include: { items: true, events: true },
    })

    // COD → commit stock immediately & clear cart
    if (isCOD) {
      for (const i of items) {
        await db.product.update({ where: { id: i.productId }, data: { stock: { decrement: i.qty }, sold: { increment: i.qty } } })
      }
      if (appliedCoupon) await db.coupon.update({ where: { code: appliedCoupon }, data: { usedCount: { increment: 1 } } })
      await db.cartItem.deleteMany({ where: { cartId: cart.id } })

      await db.activityLog.create({
        data: { userId: user?.id, userName: user?.name ?? addr.fullName, action: 'New Order', detail: `${orderNumber} placed (COD, ₹${total.toLocaleString('en-IN')})` },
      })
      return NextResponse.json({ order: serializeOrder(order, true, true), payment: null })
    }

    // Online payment → init razorpay (or demo)
    const rzp = await createRazorpayOrder(total, orderNumber)
    await db.order.update({ where: { id: order.id }, data: { razorpayOrderId: rzp.id } })

    return NextResponse.json({
      order: serializeOrder(order, true, true),
      payment: {
        razorpayOrderId: rzp.id,
        amount: Math.round(total * 100), // paise
        currency: 'INR',
        keyId: razorpayConfigured ? razorpayKeyId : 'rzp_test_demo',
        demo: !razorpayConfigured,
        prefill: { name: addr.fullName, email: contactEmail, contact: addr.phone },
      },
    })
  } catch (e) {
    console.error('order create error', e)
    return NextResponse.json({ error: 'Could not place the order. Please try again.' }, { status: 500 })
  }
}
