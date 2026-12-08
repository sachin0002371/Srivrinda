import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { serializeOrder } from '@/lib/types'
import { createRazorpayOrder, razorpayConfigured, razorpayKeyId } from '@/lib/razorpay'

// POST /api/orders/[id]/pay — (re)initialize Razorpay payment for a PENDING order
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const order = await db.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id.toUpperCase() }] },
    include: { items: true },
  })
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  if (order.paymentStatus === 'PAID') return NextResponse.json({ error: 'This order is already paid.' }, { status: 409 })
  if (order.paymentMethod !== 'RAZORPAY') return NextResponse.json({ error: 'This order is not an online-payment order.' }, { status: 400 })
  if (order.status === 'CANCELLED') return NextResponse.json({ error: 'This order was cancelled.' }, { status: 409 })

  const rzp = await createRazorpayOrder(order.total, order.orderNumber)
  await db.order.update({ where: { id: order.id }, data: { razorpayOrderId: rzp.id } })
  const addr = JSON.parse(order.shippingAddress || '{}')
  return NextResponse.json({
    payment: {
      razorpayOrderId: rzp.id,
      amount: Math.round(order.total * 100),
      currency: 'INR',
      keyId: razorpayConfigured ? razorpayKeyId : 'rzp_test_demo',
      demo: !razorpayConfigured,
      prefill: { name: order.customerName, email: order.email, contact: order.phone },
    },
    order: serializeOrder(order, true, false),
    address: addr,
  })
}
