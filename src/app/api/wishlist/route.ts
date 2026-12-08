import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'
import { serializeProduct } from '@/lib/types'

export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
  const items = await db.wishlistItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    include: { product: { include: { category: true } } },
  })
  return NextResponse.json({
    items: items
      .filter(i => i.product?.isActive)
      .map(i => ({ id: i.id, product: serializeProduct(i.product, (i.product as any).category) })),
  })
}

// POST { productId } — toggle
export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Please sign in to save favourites.' }, { status: 401 })
  const { productId } = await req.json()
  if (!productId) return NextResponse.json({ error: 'Product required.' }, { status: 400 })
  const existing = await db.wishlistItem.findUnique({
    where: { userId_productId: { userId: user.id, productId } },
  })
  if (existing) {
    await db.wishlistItem.delete({ where: { id: existing.id } })
    return NextResponse.json({ saved: false })
  }
  await db.wishlistItem.create({ data: { userId: user.id, productId } })
  return NextResponse.json({ saved: true })
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
  const productId = req.nextUrl.searchParams.get('productId')
  if (productId) {
    await db.wishlistItem.deleteMany({ where: { userId: user.id, productId } })
  } else {
    await db.wishlistItem.deleteMany({ where: { userId: user.id } })
  }
  return NextResponse.json({ ok: true })
}
