import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'

// GET /api/admin/stats — dashboard metrics
export async function GET() {
  const user = await getSessionUser()
  if (!hasPerm(user, 'products') && !hasPerm(user, 'orders') && !hasPerm(user, 'settings')) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
  }

  const paidOrders = await db.order.findMany({
    where: { status: { not: 'CANCELLED' }, OR: [{ paymentStatus: 'PAID' }, { paymentMethod: 'COD' }] },
    include: { items: true },
  })
  const revenue = paidOrders.reduce((s, o) => s + o.total, 0)
  const avgOrderValue = paidOrders.length ? Math.round(revenue / paidOrders.length) : 0

  const [totalOrders, statusGroups, totalCustomers, totalProducts, lowStock, pendingReviews, unreadMessages, subscribers, recentOrders, topProducts] = await Promise.all([
    db.order.count(),
    db.order.groupBy({ by: ['status'], _count: true }),
    db.user.count({ where: { role: 'CUSTOMER' } }),
    db.product.count(),
    db.product.findMany({ where: { stock: { lte: 6 } }, orderBy: { stock: 'asc' }, take: 6, include: { category: true } }),
    db.review.count({ where: { status: 'PENDING' } }),
    db.contactMessage.count({ where: { isRead: false } }),
    db.newsletterSubscriber.count(),
    db.order.findMany({ orderBy: { createdAt: 'desc' }, take: 8, include: { items: true } }),
    db.product.findMany({ orderBy: { sold: 'desc' }, take: 5, include: { category: true } }),
  ])

  // last 14 days revenue
  const days: { date: string; revenue: number; orders: number }[] = []
  for (let i = 13; i >= 0; i--) {
    const start = new Date(Date.now() - i * 864e5)
    start.setHours(0, 0, 0, 0)
    const end = new Date(start.getTime() + 864e5)
    const dayOrders = paidOrders.filter(o => o.createdAt >= start && o.createdAt < end)
    days.push({
      date: start.toISOString().slice(0, 10),
      revenue: dayOrders.reduce((s, o) => s + o.total, 0),
      orders: dayOrders.length,
    })
  }

  const statusCounts: Record<string, number> = {}
  for (const g of statusGroups) statusCounts[g.status] = g._count

  return NextResponse.json({
    revenue,
    avgOrderValue,
    totalOrders,
    statusCounts,
    totalCustomers,
    totalProducts,
    lowStock: lowStock.map(p => ({ id: p.id, name: p.name, slug: p.slug, stock: p.stock, images: JSON.parse(p.images || '[]'), category: p.category.name })),
    pendingReviews,
    unreadMessages,
    subscribers,
    recentOrders: recentOrders.map(o => ({
      id: o.id, orderNumber: o.orderNumber, customerName: o.customerName, email: o.email,
      status: o.status, paymentStatus: o.paymentStatus, total: o.total, itemCount: o.items.length,
      createdAt: o.createdAt.toISOString(),
    })),
    topProducts: topProducts.map(p => ({ id: p.id, name: p.name, slug: p.slug, sold: p.sold, price: p.price, images: JSON.parse(p.images || '[]'), category: p.category.name })),
    daily: days,
  })
}
