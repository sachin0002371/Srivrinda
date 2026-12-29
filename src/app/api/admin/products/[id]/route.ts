import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'
import { serializeProduct } from '@/lib/types'

// GET /api/admin/products/[id] — single product (admin, includes inactive)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'products')) return NextResponse.json({ error: 'Products permission required.' }, { status: 403 })
  const { id } = await params
  const product = await db.product.findUnique({ where: { id }, include: { category: true } })
  if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 })
  return NextResponse.json({ product: serializeProduct(product, product.category) })
}

// PATCH /api/admin/products/[id] — update product
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'products')) return NextResponse.json({ error: 'Products permission required.' }, { status: 403 })
  const { id } = await params
  const existing = await db.product.findUnique({ where: { id }, include: { category: true } })
  if (!existing) return NextResponse.json({ error: 'Product not found.' }, { status: 404 })
  const b = await req.json()

  const data: any = {}
  if (b.name) data.name = String(b.name).trim()
  if (b.description) data.description = String(b.description).trim()
  if ('fabric' in b) data.fabric = b.fabric || null
  if ('work' in b) data.work = b.work || null
  if ('occasion' in b) data.occasion = b.occasion || null
  if ('price' in b) data.price = Math.max(1, parseInt(b.price) || 1)
  if ('mrp' in b) data.mrp = Math.max(data.price ?? existing.price, parseInt(b.mrp) || existing.mrp)
  if ('categoryId' in b && b.categoryId) data.categoryId = b.categoryId
  if ('images' in b) data.images = JSON.stringify(Array.isArray(b.images) ? b.images.filter(Boolean) : [])
  if ('sizes' in b) data.sizes = JSON.stringify(Array.isArray(b.sizes) ? b.sizes.filter(Boolean) : ['Free Size'])
  if ('colors' in b) data.colors = JSON.stringify(Array.isArray(b.colors) ? b.colors.filter(Boolean) : [])
  if ('stock' in b) data.stock = Math.max(0, parseInt(b.stock) || 0)
  if ('isFeatured' in b) data.isFeatured = !!b.isFeatured
  if ('isNewArrival' in b) data.isNewArrival = !!b.isNewArrival
  if ('isActive' in b) data.isActive = !!b.isActive

  const product = await db.product.update({ where: { id }, data, include: { category: true } })
  await db.activityLog.create({
    data: { userId: user!.id, userName: user!.name, action: 'Product Update', detail: `Updated "${product.name}"` },
  })
  revalidatePath('/', 'layout')
  revalidatePath(`/product/${product.slug}`)
  return NextResponse.json({ product: serializeProduct(product, product.category) })
}

// DELETE /api/admin/products/[id]
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'products')) return NextResponse.json({ error: 'Products permission required.' }, { status: 403 })
  const { id } = await params
  const existing = await db.product.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Product not found.' }, { status: 404 })
  try {
    await db.product.delete({ where: { id } })
    await db.activityLog.create({
      data: { userId: user!.id, userName: user!.name, action: 'Product Delete', detail: `Deleted "${existing.name}"` },
    })
    revalidatePath('/', 'layout')
    revalidatePath(`/product/${existing.slug}`)
    return NextResponse.json({ ok: true })
  } catch {
    // referenced by order items → soft-delete
    await db.product.update({ where: { id }, data: { isActive: false, stock: 0 } })
    revalidatePath('/', 'layout')
    revalidatePath(`/product/${existing.slug}`)
    return NextResponse.json({ ok: true, softDeleted: true, message: 'Product is referenced by orders — archived instead of deleted.' })
  }
}
