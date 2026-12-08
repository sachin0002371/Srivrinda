import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
  const addresses = await db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] })
  return NextResponse.json({ addresses })
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
  const b = await req.json()
  const required = [b.fullName, b.phone, b.line1, b.city, b.state, b.pincode]
  if (required.some(v => !v || !String(v).trim())) {
    return NextResponse.json({ error: 'All fields marked * are required.' }, { status: 400 })
  }
  if (!/^\d{6}$/.test(String(b.pincode))) {
    return NextResponse.json({ error: 'PIN code must be 6 digits.' }, { status: 400 })
  }
  const count = await db.address.count({ where: { userId: user.id } })
  const isDefault = b.isDefault || count === 0
  if (isDefault) await db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } })
  const address = await db.address.create({
    data: {
      userId: user.id,
      label: b.label || 'Home',
      fullName: String(b.fullName).trim(),
      phone: String(b.phone).trim(),
      line1: String(b.line1).trim(),
      line2: b.line2 ? String(b.line2).trim() : null,
      city: String(b.city).trim(),
      state: String(b.state).trim(),
      pincode: String(b.pincode).trim(),
      isDefault,
    },
  })
  return NextResponse.json({ address })
}
