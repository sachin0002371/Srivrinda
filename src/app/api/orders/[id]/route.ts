import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'
import { serializeOrder } from '@/lib/types'

// GET /api/orders/[id] — detail by db id or orderNumber (owner or order-number holder)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const order = await db.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id.toUpperCase() }] },
    include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
  })
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  return NextResponse.json({ order: serializeOrder(order, true, true) })
}
