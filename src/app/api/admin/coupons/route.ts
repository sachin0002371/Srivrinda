import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'

// GET /api/admin/coupons
export async function GET() {
  const user = await getSessionUser()
  if (!hasPerm(user, 'coupons')) return NextResponse.json({ error: 'Coupons permission required.' }, { status: 403 })
  const coupons = await db.coupon.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json({
    coupons: coupons.map(c => ({
      ...c, expiresAt: c.expiresAt?.toISOString() ?? null, createdAt: c.createdAt.toISOString(),
    })),
  })
}

// POST — create coupon
export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'coupons')) return NextResponse.json({ error: 'Coupons permission required.' }, { status: 403 })
  const b = await req.json()
  if (!b.code || !b.value) return NextResponse.json({ error: 'Code and value are required.' }, { status: 400 })
  const code = String(b.code).toUpperCase().trim()
  const exists = await db.coupon.findUnique({ where: { code } })
  if (exists) return NextResponse.json({ error: 'Coupon code already exists.' }, { status: 409 })
  if (b.type === 'PERCENT' && (b.value < 1 || b.value > 90)) {
    return NextResponse.json({ error: 'Percent discount must be between 1 and 90.' }, { status: 400 })
  }
  const coupon = await db.coupon.create({
    data: {
      code,
      type: b.type === 'FLAT' ? 'FLAT' : 'PERCENT',
      value: Math.max(1, parseInt(b.value) || 0),
      minAmount: Math.max(0, parseInt(b.minAmount) || 0),
      maxDiscount: b.maxDiscount ? parseInt(b.maxAmount) || null : null,
      usageLimit: b.usageLimit ? parseInt(b.usageLimit) : null,
      active: b.active !== false,
      expiresAt: b.expiresAt ? new Date(b.expiresAt) : null,
    },
  })
  await db.activityLog.create({
    data: { userId: user!.id, userName: user!.name, action: 'Coupon Create', detail: `Created ${coupon.code}` },
  })
  return NextResponse.json({ coupon: { ...coupon, expiresAt: coupon.expiresAt?.toISOString() ?? null, createdAt: coupon.createdAt.toISOString() } })
}
