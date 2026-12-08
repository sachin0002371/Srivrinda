import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'
import { readCartToken } from '@/lib/cart'
import { serializeOrder } from '@/lib/types'
import { verifyRazorpaySignature } from '@/lib/razorpay'

// POST /api/payment/verify — verify Razorpay callback & confirm order
export async function POST(req: NextRequest) {
  try {
    const { orderNumber, razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json()
    if (!orderNumber || !razorpay_order_id || !razorpay_payment_id) {
      return NextResponse.json({ error: 'Payment reference missing.' }, { status: 400 })
    }
    const order = await db.order.findUnique({
      where: { orderNumber: String(orderNumber).toUpperCase() },
      include: { items: true, events: true },
    })
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
    if (order.paymentStatus === 'PAID') {
      return NextResponse.json({ order: serializeOrder(order, true, true), alreadyPaid: true })
    }

    const valid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature || '')
    if (!valid) {
      await db.order.update({ where: { id: order.id }, data: { paymentStatus: 'FAILED' } })
      await db.orderEvent.create({ data: { orderId: order.id, status: 'PENDING', note: 'Payment signature verification failed' } })
      return NextResponse.json({ error: 'Payment verification failed. If money was deducted it will be refunded in 5-7 days.' }, { status: 400 })
    }
    if (order.razorpayOrderId && order.razorpayOrderId !== razorpay_order_id && !razorpay_order_id.startsWith('order_demo')) {
      return NextResponse.json({ error: 'Payment does not match this order.' }, { status: 400 })
    }

    // success — commit stock, coupon, cart, status
    for (const item of order.items) {
      if (item.productId) {
        await db.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.qty }, sold: { increment: item.qty } },
        }).catch(() => {})
      }
    }
    if (order.couponCode) {
      await db.coupon.update({ where: { code: order.couponCode }, data: { usedCount: { increment: 1 } } }).catch(() => {})
    }
    // clear the paying user's cart
    const user = await getSessionUser()
    if (user) {
      await db.cartItem.deleteMany({ where: { cart: { userId: user.id } } })
    } else {
      const token = await readCartToken()
      if (token) await db.cartItem.deleteMany({ where: { cart: { token } } }).catch(() => {})
    }

    const updated = await db.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'PAID',
        status: 'CONFIRMED',
        razorpayPaymentId: razorpay_payment_id,
      },
      include: { items: true, events: true },
    })
    await db.orderEvent.create({
      data: { orderId: order.id, status: 'CONFIRMED', note: `Payment received · Ref ${razorpay_payment_id}` },
    })

    await db.activityLog.create({
      data: {
        userId: user?.id, userName: user?.name ?? order.customerName,
        action: 'Payment Received', detail: `${order.orderNumber} paid ₹${order.total.toLocaleString('en-IN')}`,
      },
    })

    return NextResponse.json({ order: serializeOrder(updated, true, true) })
  } catch (e) {
    console.error('payment verify error', e)
    return NextResponse.json({ error: 'Verification failed. Please contact support.' }, { status: 500 })
  }
}
