import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const categories = await db.category.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  })
  return NextResponse.json({
    categories: categories.map(c => ({
      id: c.id, name: c.name, slug: c.slug, tagline: c.tagline,
      description: c.description, image: c.image,
      productCount: (c as any)._count?.products ?? 0,
    })),
  })
}
