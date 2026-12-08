import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
  const { id } = await params
  const b = await req.json()
  const existing = await db.address.findFirst({ where: { id, userId: user.id } })
  if (!existing) return NextResponse.json({ error: 'Address not found.' }, { status: 404 })
  if (b.isDefault) await db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } })
  const data: any = {}
  for (const k of ['label', 'fullName', 'phone', 'line1', 'line2', 'city', 'state', 'pincode', 'isDefault']) {
    if (b[k] !== undefined) data[k] = b[k]
  }
  const address = await db.address.update({ where: { id }, data })
  return NextResponse.json({ address })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
  const { id } = await params
  const existing = await db.address.findFirst({ where: { id, userId: user.id } })
  if (!existing) return NextResponse.json({ error: 'Address not found.' }, { status: 404 })
  await db.address.delete({ where: { id } })
  const rest = await db.address.findMany({ where: { userId: user.id } })
  if (existing.isDefault && rest.length > 0) {
    await db.address.update({ where: { id: rest[0].id }, data: { isDefault: true } })
  }
  return NextResponse.json({ ok: true })
}
