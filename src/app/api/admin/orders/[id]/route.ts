import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'
import { serializeOrder } from '@/lib/types'
import { ORDER_STATUSES } from '@/lib/constants'

// GET — order detail with timeline
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'orders') && !hasPerm(user, 'customers')) {
    return NextResponse.json({ error: 'Orders permission required.' }, { status: 403 })
  }
  const { id } = await params
  const order = await db.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id.toUpperCase() }] },
    include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
  })
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  return NextResponse.json({
    order: serializeOrder(order, true, true),
    shippingAddress: JSON.parse(order.shippingAddress || '{}'),
  })
}

// PATCH — update status / tracking / note
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'orders')) return NextResponse.json({ error: 'Orders permission required.' }, { status: 403 })
  const { id } = await params
  const b = await req.json()
  const order = await db.order.findFirst({ where: { OR: [{ id }, { orderNumber: id.toUpperCase() }] }, include: { items: true } })
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })

  if (b.status && !ORDER_STATUSES.includes(b.status)) {
    return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
  }
  const prevStatus = order.status
  const newStatus = b.status || order.status

  // stock restore/take on cancel
  if (newStatus === 'CANCELLED' && prevStatus !== 'CANCELLED') {
    const stockWasTaken = order.paymentStatus === 'PAID' || order.paymentMethod === 'COD'
    if (stockWasTaken) {
      for (const item of order.items) {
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
      data: { status: 'CANCELLED', paymentStatus: order.paymentStatus === 'PAID' ? 'REFUNDED' : order.paymentStatus },
    })
  } else {
    const data: any = {}
    if (b.status) data.status = b.status
    if ('trackingNumber' in b) data.trackingNumber = b.trackingNumber || null
    if ('notes' in b) data.notes = b.notes || null
    await db.order.update({ where: { id: order.id }, data })
  }

  const note = b.note
    ? String(b.note)
    : b.status && b.status !== prevStatus
      ? `Status updated to ${b.status} by ${user?.name ?? 'admin'}`
      : 'Order updated'

  await db.orderEvent.create({ data: { orderId: order.id, status: newStatus, note } })
  await db.activityLog.create({
    data: {
      userId: user!.id, userName: user!.name, action: 'Order Update',
      detail: `${order.orderNumber} → ${newStatus}` + (b.trackingNumber ? ` · AWB ${b.trackingNumber}` : ''),
    },
  })

  const updated = await db.order.findUnique({
    where: { id: order.id },
    include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
  })
  return NextResponse.json({ order: serializeOrder(updated!, true, true) })
}
