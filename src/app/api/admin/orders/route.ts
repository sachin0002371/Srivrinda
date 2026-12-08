import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'
import { serializeOrder } from '@/lib/types'
import { ORDER_STATUSES } from '@/lib/constants'

// GET /api/admin/orders — filterable list
export async function GET(req: NextRequest) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'orders')) return NextResponse.json({ error: 'Orders permission required.' }, { status: 403 })
  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') || '1'))
  const perPage = 12
  const status = sp.get('status') || ''
  const search = sp.get('search') || ''

  const where: any = {}
  if (status && ORDER_STATUSES.includes(status as any)) where.status = status
  if (search) where.OR = [
    { orderNumber: { contains: search.toUpperCase() } },
    { customerName: { contains: search } },
    { email: { contains: search } },
    { phone: { contains: search } },
  ]

  const [total, orders] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where, orderBy: { createdAt: 'desc' },
      skip: (page - 1) * perPage, take: perPage,
      include: { items: true },
    }),
  ])
  return NextResponse.json({
    orders: orders.map(o => serializeOrder(o, true)),
    total, page, totalPages: Math.ceil(total / perPage),
  })
}
