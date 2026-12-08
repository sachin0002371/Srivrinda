import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { serializeProduct } from '@/lib/types'

// GET /api/products/[slug] — product detail + approved reviews
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const product = await db.product.findFirst({
    where: { slug, isActive: true },
    include: { category: true },
  })
  if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 })

  const reviews = await db.review.findMany({
    where: { productId: product.id, status: 'APPROVED' },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })

  const related = await db.product.findMany({
    where: { categoryId: product.categoryId, isActive: true, id: { not: product.id } },
    take: 4,
    include: { category: true },
  })

  return NextResponse.json({
    product: serializeProduct(product, product.category),
    reviews: reviews.map(r => ({
      id: r.id, name: r.name, rating: r.rating, title: r.title, comment: r.comment,
      createdAt: r.createdAt.toISOString(),
    })),
    related: related.map(p => serializeProduct(p, p.category)),
  })
}
