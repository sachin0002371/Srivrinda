import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/payment/failed — mark payment attempt failed
export async function POST(req: NextRequest) {
  const { orderNumber, reason } = await req.json()
  if (!orderNumber) return NextResponse.json({ error: 'Order reference required.' }, { status: 400 })
  const order = await db.order.findUnique({ where: { orderNumber: String(orderNumber).toUpperCase() } })
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  if (order.paymentStatus === 'PAID') return NextResponse.json({ ok: true, alreadyPaid: true })
  await db.order.update({ where: { id: order.id }, data: { paymentStatus: 'FAILED' } })
  await db.orderEvent.create({
    data: { orderId: order.id, status: 'PENDING', note: 'Payment attempt failed' + (reason ? ` · ${reason}` : '') },
  })
  return NextResponse.json({ ok: true })
}
