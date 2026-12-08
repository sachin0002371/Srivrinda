import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'coupons')) return NextResponse.json({ error: 'Coupons permission required.' }, { status: 403 })
  const { id } = await params
  const b = await req.json()
  const data: any = {}
  if ('active' in b) data.active = !!b.active
  if ('value' in b) data.value = Math.max(1, parseInt(b.value) || 1)
  if ('minAmount' in b) data.minAmount = Math.max(0, parseInt(b.minAmount) || 0)
  if ('usageLimit' in b) data.usageLimit = b.usageLimit ? parseInt(b.usageLimit) : null
  if ('expiresAt' in b) data.expiresAt = b.expiresAt ? new Date(b.expiresAt) : null
  const coupon = await db.coupon.update({ where: { id }, data })
  return NextResponse.json({ coupon: { ...coupon, expiresAt: coupon.expiresAt?.toISOString() ?? null, createdAt: coupon.createdAt.toISOString() } })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'coupons')) return NextResponse.json({ error: 'Coupons permission required.' }, { status: 403 })
  const { id } = await params
  await db.coupon.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
