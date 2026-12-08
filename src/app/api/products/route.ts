import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { buildProductWhere, buildProductOrderBy, serializeProduct } from '@/lib/types'

// GET /api/products — public catalog listing with filters
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') || '1'))
  const perPage = Math.min(48, Math.max(1, parseInt(sp.get('perPage') || '12')))

  const where = buildProductWhere({
    category: sp.get('category') || undefined,
    search: sp.get('search') || undefined,
    sort: sp.get('sort') || undefined,
    min: sp.get('min') ? parseInt(sp.get('min')!) : undefined,
    max: sp.get('max') ? parseInt(sp.get('max')!) : undefined,
    size: sp.get('size') || undefined,
    featured: sp.get('featured') === 'true' || undefined,
    newArrival: sp.get('new') === 'true' || undefined,
    isActive: true,
  })

  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy: buildProductOrderBy(sp.get('sort') || undefined),
      skip: (page - 1) * perPage,
      take: perPage,
      include: { category: true },
    }),
  ])

  return NextResponse.json({
    products: products.map(p => serializeProduct(p, p.category)),
    total,
    page,
    perPage,
    totalPages: Math.ceil(total / perPage),
  })
}
