import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ user: null })
  return NextResponse.json({ user })
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 })
  const body = await req.json().catch(() => ({}))

  const data: any = {}
  if (body.name) data.name = String(body.name).trim()
  if (body.phone !== undefined) data.phone = body.phone ? String(body.phone).trim() : null

  if (body.currentPassword && body.newPassword) {
    const full = await db.user.findUnique({ where: { id: user.id } })
    if (!full || !bcrypt.compareSync(body.currentPassword, full.passwordHash)) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 })
    }
    if (String(body.newPassword).length < 6) {
      return NextResponse.json({ error: 'New password must be at least 6 characters.' }, { status: 400 })
    }
    data.passwordHash = bcrypt.hashSync(String(body.newPassword), 10)
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 })
  }
  await db.user.update({ where: { id: user.id }, data })
  const updated = await db.user.findUnique({ where: { id: user.id }, select: { id: true, name: true, email: true, phone: true, role: true, permissions: true } })
  return NextResponse.json({ user: { ...updated, permissions: updated?.permissions?.split(',').filter(Boolean) ?? [] } })
}
