import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'

// GET /api/admin/reviews — all reviews for moderation
export async function GET(req: NextRequest) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'reviews')) return NextResponse.json({ error: 'Reviews permission required.' }, { status: 403 })
  const status = req.nextUrl.searchParams.get('status') || ''
  const where: any = {}
  if (status === 'PENDING' || status === 'APPROVED' || status === 'REJECTED') where.status = status
  const reviews = await db.review.findMany({
    where, orderBy: { createdAt: 'desc' }, take: 100,
    include: { product: { select: { name: true, slug: true } } },
  })
  return NextResponse.json({
    reviews: reviews.map(r => ({
      id: r.id, name: r.name, rating: r.rating, title: r.title, comment: r.comment,
      status: r.status, createdAt: r.createdAt.toISOString(),
      productName: (r.product as any)?.name, productSlug: (r.product as any)?.slug,
    })),
  })
}
