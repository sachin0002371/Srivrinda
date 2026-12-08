import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

// POST /api/orders/[id]/cancel — customer cancels an unshipped order
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
  const { id } = await params
  const order = await db.order.findFirst({ where: { OR: [{ id }, { orderNumber: id.toUpperCase() }] } })
  if (!order || order.userId !== user.id) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  }
  if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
    return NextResponse.json({ error: 'This order can no longer be cancelled. Please contact support.' }, { status: 409 })
  }
  const items = await db.orderItem.findMany({ where: { orderId: order.id } })
  const stockWasTaken = order.paymentStatus === 'PAID' || order.paymentMethod === 'COD'
  if (stockWasTaken) {
    for (const item of items) {
      if (item.productId) {
        await db.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.qty }, sold: { decrement: item.qty } },
        }).catch(() => {})
      }
    }
  }
  await db.order.update({
    where: { id: order.id },
    data: {
      status: 'CANCELLED',
      paymentStatus: order.paymentStatus === 'PAID' ? 'REFUNDED' : order.paymentStatus,
    },
  })
  await db.orderEvent.create({
    data: {
      orderId: order.id, status: 'CANCELLED',
      note: order.paymentStatus === 'PAID' ? 'Cancelled by customer · Refund initiated to original payment method' : 'Cancelled by customer',
    },
  })
  await db.activityLog.create({
    data: { userId: user.id, userName: user.name, action: 'Order Cancelled', detail: `${order.orderNumber} cancelled by customer` },
  })
  return NextResponse.json({ ok: true })
}
