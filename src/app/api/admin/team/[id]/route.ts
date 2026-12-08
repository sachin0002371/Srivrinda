import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'
import { PERMISSION_KEYS } from '@/lib/constants'

async function memberOr404(id: string) {
  const member = await db.user.findUnique({ where: { id } })
  if (!member || member.role !== 'ADMIN') return null
  return member
}

// PATCH — update member permissions / profile / password (cannot demote/remove self's full access)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'team')) return NextResponse.json({ error: 'Team permission required.' }, { status: 403 })
  const { id } = await params
  const member = await memberOr404(id)
  if (!member) return NextResponse.json({ error: 'Team member not found.' }, { status: 404 })
  const b = await req.json()

  const isSelf = user!.id === member.id
  if (isSelf && (b.permissions !== undefined || b.fullAccess !== undefined)) {
    return NextResponse.json({ error: 'You cannot change your own permissions. Ask another full-access admin.' }, { status: 400 })
  }
  if (member.permissions.includes('full') && !user!.permissions.includes('full')) {
    return NextResponse.json({ error: 'Only a full-access admin can modify another full-access admin.' }, { status: 403 })
  }

  const data: any = {}
  if (b.name) data.name = String(b.name).trim()
  if ('phone' in b) data.phone = b.phone || null
  if (b.password) {
    if (String(b.password).length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 })
    data.passwordHash = bcrypt.hashSync(String(b.password), 10)
  }
  if (b.permissions !== undefined || b.fullAccess !== undefined) {
    let permissions: string[]
    if (b.fullAccess) {
      permissions = ['full']
    } else {
      const requested: string[] = Array.isArray(b.permissions) ? b.permissions : []
      permissions = requested.filter(p => PERMISSION_KEYS.includes(p as any))
      if (permissions.length === 0) {
        return NextResponse.json({ error: 'Select at least one permission.' }, { status: 400 })
      }
    }
    data.permissions = permissions.join(',')
  }
  const updated = await db.user.update({ where: { id }, data })
  await db.activityLog.create({
    data: {
      userId: user!.id, userName: user!.name, action: 'Team Permission Update',
      detail: `${updated.name} → ${updated.permissions}`,
    },
  })
  return NextResponse.json({
    member: {
      id: updated.id, name: updated.name, email: updated.email, phone: updated.phone,
      permissions: updated.permissions.split(',').filter(Boolean),
    },
  })
}

// DELETE — remove admin member (not self, not last full admin)
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'team')) return NextResponse.json({ error: 'Team permission required.' }, { status: 403 })
  const { id } = await params
  if (user!.id === id) return NextResponse.json({ error: 'You cannot remove your own account.' }, { status: 400 })
  const member = await memberOr404(id)
  if (!member) return NextResponse.json({ error: 'Team member not found.' }, { status: 404 })
  if (member.permissions.includes('full')) {
    const fullAdmins = await db.user.count({ where: { role: 'ADMIN', permissions: { contains: 'full' } } })
    if (fullAdmins <= 1) {
      return NextResponse.json({ error: 'Cannot remove the last full-access admin.' }, { status: 409 })
    }
  }
  await db.user.delete({ where: { id } })
  await db.activityLog.create({
    data: { userId: user!.id, userName: user!.name, action: 'Team Member Removed', detail: `${member.name} removed from team` },
  })
  return NextResponse.json({ ok: true })
}
