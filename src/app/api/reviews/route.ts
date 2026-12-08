import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

// POST — submit a product review (moderated)
export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Please sign in to write a review.' }, { status: 401 })
  const { productId, rating, title, comment } = await req.json()
  if (!productId || !rating || !comment) {
    return NextResponse.json({ error: 'Rating and review text are required.' }, { status: 400 })
  }
  const r = Math.max(1, Math.min(5, parseInt(rating)))
  const product = await db.product.findUnique({ where: { id: productId } })
  if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 })

  const existing = await db.review.findFirst({ where: { productId, userId: user.id } })
  if (existing) return NextResponse.json({ error: 'You have already reviewed this product.' }, { status: 409 })

  await db.review.create({
    data: {
      productId, userId: user.id, name: user.name || user.email.split('@')[0],
      rating: r, title: title ? String(title).trim() : null, comment: String(comment).trim(),
      status: 'PENDING',
    },
  })
  return NextResponse.json({ ok: true, message: 'Thank you! Your review will appear after moderation.' })
}
