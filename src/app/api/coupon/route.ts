import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/coupon — validate coupon against a subtotal
export async function POST(req: NextRequest) {
  const { code, subtotal } = await req.json()
  if (!code || !subtotal) return NextResponse.json({ error: 'Coupon code and cart value required.' }, { status: 400 })
  const coupon = await db.coupon.findUnique({ where: { code: String(code).toUpperCase().trim() } })
  if (!coupon || !coupon.active) return NextResponse.json({ error: 'Invalid coupon code.' }, { status: 404 })
  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    return NextResponse.json({ error: 'This coupon has expired.' }, { status: 410 })
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return NextResponse.json({ error: 'This coupon has reached its usage limit.' }, { status: 409 })
  }
  if (subtotal < coupon.minAmount) {
    return NextResponse.json(
      { error: `Add items worth ₹${(coupon.minAmount - subtotal).toLocaleString('en-IN')} more to use this coupon.` },
      { status: 409 },
    )
  }
  let discount: number
  if (coupon.type === 'PERCENT') {
    discount = Math.round(subtotal * (coupon.value / 100))
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount)
  } else {
    discount = Math.min(coupon.value, subtotal)
  }
  return NextResponse.json({ valid: true, code: coupon.code, type: coupon.type, value: coupon.value, discount })
}
