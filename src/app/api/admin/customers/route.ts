import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'

// GET /api/admin/customers — customers with aggregates
export async function GET(req: NextRequest) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'customers')) return NextResponse.json({ error: 'Customers permission required.' }, { status: 403 })
  const sp = req.nextUrl.searchParams
  const search = sp.get('search') || ''

  const where: any = { role: 'CUSTOMER' }
  if (search) where.OR = [
    { name: { contains: search } },
    { email: { contains: search } },
    { phone: { contains: search } },
  ]

  const customers = await db.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { orders: { select: { total: true, status: true, createdAt: true } }, _count: { select: { orders: true, reviews: true } } },
  })
  return NextResponse.json({
    customers: customers.map(c => {
      const validOrders = c.orders.filter(o => o.status !== 'CANCELLED')
      return {
        id: c.id, name: c.name, email: c.email, phone: c.phone,
        createdAt: c.createdAt.toISOString(),
        orderCount: (c as any)._count.orders,
        reviewCount: (c as any)._count.reviews,
        lifetimeValue: validOrders.reduce((s, o) => s + o.total, 0),
        lastOrderAt: c.orders.length
          ? c.orders.map(o => o.createdAt).sort((a: any, b: any) => b - a)[0]?.toISOString()
          : null,
      }
    }),
  })
}
