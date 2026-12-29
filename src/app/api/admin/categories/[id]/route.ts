import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'products')) return NextResponse.json({ error: 'Products permission required.' }, { status: 403 })
  const { id } = await params
  const b = await req.json()
  const existing = await db.category.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Category not found.' }, { status: 404 })
  const data: any = {}
  if (b.name) data.name = String(b.name).trim()
  if ('tagline' in b) data.tagline = b.tagline || null
  if ('description' in b) data.description = b.description || null
  if ('image' in b) data.image = b.image || null
  if ('featured' in b) data.featured = !!b.featured
  if ('sortOrder' in b) data.sortOrder = parseInt(b.sortOrder) || existing.sortOrder
  const category = await db.category.update({ where: { id }, data })
  revalidatePath('/', 'layout')
  return NextResponse.json({ category })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'products')) return NextResponse.json({ error: 'Products permission required.' }, { status: 403 })
  const { id } = await params
  const count = await db.product.count({ where: { categoryId: id } })
  if (count > 0) {
    return NextResponse.json({ error: `Cannot delete — ${count} products use this category. Move them first.` }, { status: 409 })
  }
  await db.category.delete({ where: { id } })
  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true })
}
