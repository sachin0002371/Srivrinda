import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { serializeProduct } from '@/lib/types'

// GET /api/search?q= — quick search suggestions for the header
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') || '').trim()
  if (q.length < 2) return NextResponse.json({ products: [], categories: [] })
  const [products, categories] = await Promise.all([
    db.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q } },
          { description: { contains: q } },
          { fabric: { contains: q } },
          { work: { contains: q } },
          { occasion: { contains: q } },
        ],
      },
      take: 6,
      include: { category: true },
    }),
    db.category.findMany({ where: { name: { contains: q } }, take: 3 }),
  ])
  return NextResponse.json({
    products: products.map(p => serializeProduct(p, p.category)),
    categories: categories.map(c => ({ name: c.name, slug: c.slug, image: c.image })),
  })
}
