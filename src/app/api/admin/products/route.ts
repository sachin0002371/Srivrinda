import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'
import { serializeProduct, safeJson } from '@/lib/types'

// GET /api/admin/products — full admin listing (includes inactive)
export async function GET(req: NextRequest) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'products')) return NextResponse.json({ error: 'Products permission required.' }, { status: 403 })

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') || '1'))
  const perPage = 12
  const search = sp.get('search') || ''
  const category = sp.get('category') || ''
  const status = sp.get('status') || ''

  const where: any = {}
  if (search) where.OR = [
    { name: { contains: search } },
    { sku: { contains: search } },
  ]
  if (category) where.category = { slug: category }
  if (status === 'active') where.isActive = true
  if (status === 'inactive') where.isActive = false
  if (status === 'lowstock') where.stock = { lte: 6 }

  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where, include: { category: true },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * perPage, take: perPage,
    }),
  ])
  return NextResponse.json({
    products: products.map(p => serializeProduct(p, p.category)),
    total, page, totalPages: Math.ceil(total / perPage),
  })
}

// POST /api/admin/products — create product
export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'products')) return NextResponse.json({ error: 'Products permission required.' }, { status: 403 })
  const b = await req.json()

  if (!b.name || !b.price || !b.categoryId || !b.description) {
    return NextResponse.json({ error: 'Name, category, price and description are required.' }, { status: 400 })
  }
  const slugBase = String(b.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
  let slug = slugBase || `product-${Date.now()}`
  for (let i = 0; i < 5; i++) {
    const exists = await db.product.findUnique({ where: { slug } })
    if (!exists) break
    slug = `${slugBase}-${Math.floor(Math.random() * 900 + 100)}`
  }
  let sku = b.sku || `SV-${Date.now().toString(36).toUpperCase()}`
  const skuExists = await db.product.findUnique({ where: { sku } })
  if (skuExists) sku = `${sku}-${Math.floor(Math.random() * 900 + 100)}`

  const product = await db.product.create({
    data: {
      name: String(b.name).trim(),
      slug, sku,
      description: String(b.description).trim(),
      fabric: b.fabric || null,
      work: b.work || null,
      occasion: b.occasion || null,
      price: Math.max(1, parseInt(b.price) || 0),
      mrp: Math.max(parseInt(b.price) || 0, parseInt(b.mrp) || 0),
      categoryId: b.categoryId,
      images: JSON.stringify(Array.isArray(b.images) ? b.images.filter(Boolean) : []),
      sizes: JSON.stringify(Array.isArray(b.sizes) ? b.sizes.filter(Boolean) : ['Free Size']),
      colors: JSON.stringify(Array.isArray(b.colors) ? b.colors.filter(Boolean) : []),
      stock: Math.max(0, parseInt(b.stock) || 0),
      isFeatured: !!b.isFeatured,
      isNewArrival: !!b.isNewArrival,
      isActive: b.isActive !== false,
    },
    include: { category: true },
  })
  await db.activityLog.create({
    data: { userId: user!.id, userName: user!.name, action: 'Product Upload', detail: `Created "${product.name}" (₹${product.price.toLocaleString('en-IN')})` },
  })
  revalidatePath('/', 'layout')
  return NextResponse.json({ product: serializeProduct(product, product.category) })
}
