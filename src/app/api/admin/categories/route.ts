import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'

// GET /api/admin/categories
export async function GET() {
  const user = await getSessionUser()
  if (!hasPerm(user, 'products')) return NextResponse.json({ error: 'Products permission required.' }, { status: 403 })
  const categories = await db.category.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { _count: { select: { products: true } } },
  })
  return NextResponse.json({
    categories: categories.map(c => ({
      ...c, productCount: (c as any)._count?.products ?? 0,
    })),
  })
}

// POST — create category
export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'products')) return NextResponse.json({ error: 'Products permission required.' }, { status: 403 })
  const b = await req.json()
  if (!b.name) return NextResponse.json({ error: 'Category name is required.' }, { status: 400 })
  const slug = String(b.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const exists = await db.category.findUnique({ where: { slug } })
  if (exists) return NextResponse.json({ error: 'A category with this name already exists.' }, { status: 409 })
  const category = await db.category.create({
    data: {
      name: String(b.name).trim(), slug,
      tagline: b.tagline || null, description: b.description || null,
      image: b.image || null, featured: b.featured !== false,
      sortOrder: parseInt(b.sortOrder) || 99,
    },
  })
  await db.activityLog.create({
    data: { userId: user!.id, userName: user!.name, action: 'Category Create', detail: `Created category "${category.name}"` },
  })
  revalidatePath('/', 'layout')
  return NextResponse.json({ category })
}
