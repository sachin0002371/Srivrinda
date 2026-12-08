import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'

// PATCH — approve / reject review & recompute product rating
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'reviews')) return NextResponse.json({ error: 'Reviews permission required.' }, { status: 403 })
  const { id } = await params
  const b = await req.json()
  if (!['APPROVED', 'REJECTED', 'PENDING'].includes(b.status)) {
    return NextResponse.json({ error: 'Invalid review status.' }, { status: 400 })
  }
  const review = await db.review.findUnique({ where: { id } })
  if (!review) return NextResponse.json({ error: 'Review not found.' }, { status: 404 })
  await db.review.update({ where: { id }, data: { status: b.status } })

  // recompute rating from approved reviews
  const approved = await db.review.findMany({ where: { productId: review.productId, status: 'APPROVED' } })
  const rating = approved.length ? approved.reduce((s, r) => s + r.rating, 0) / approved.length : 0
  await db.product.update({ where: { id: review.productId }, data: { rating: Math.round(rating * 10) / 10, reviewCount: approved.length } })

  await db.activityLog.create({
    data: { userId: user!.id, userName: user!.name, action: 'Review Moderation', detail: `Review ${b.status.toLowerCase()} for "${(review as any).title ?? 'review'}"` },
  })
  return NextResponse.json({ ok: true, rating: Math.round(rating * 10) / 10, reviewCount: approved.length })
}
