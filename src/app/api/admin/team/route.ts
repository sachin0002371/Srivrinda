import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'
import { PERMISSION_KEYS } from '@/lib/constants'

// GET /api/admin/team — admin team members & their permission sets
export async function GET() {
  const user = await getSessionUser()
  if (!hasPerm(user, 'team')) return NextResponse.json({ error: 'Team permission required.' }, { status: 403 })
  const members = await db.user.findMany({
    where: { role: 'ADMIN' },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true, name: true, email: true, phone: true, permissions: true,
      createdAt: true, updatedAt: true,
      _count: { select: { activityLogs: true } },
    },
  })
  return NextResponse.json({
    members: members.map(m => ({
      id: m.id, name: m.name, email: m.email, phone: m.phone,
      permissions: m.permissions ? m.permissions.split(',').filter(Boolean) : [],
      isFull: m.permissions.includes('full'),
      activityCount: (m as any)._count.activityLogs,
      createdAt: m.createdAt.toISOString(),
    })),
  })
}

// POST — invite/add admin team member with granular permissions
export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'team')) return NextResponse.json({ error: 'Team permission required.' }, { status: 403 })
  const b = await req.json()
  if (!b.name || !b.email || !b.password) {
    return NextResponse.json({ error: 'Name, email and password are required.' }, { status: 400 })
  }
  if (String(b.password).length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 })
  }
  const email = String(b.email).toLowerCase().trim()
  const exists = await db.user.findUnique({ where: { email } })
  if (exists) return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 })

  let permissions: string[] = []
  if (b.fullAccess) {
    permissions = ['full']
  } else {
    const requested: string[] = Array.isArray(b.permissions) ? b.permissions : []
    permissions = requested.filter(p => PERMISSION_KEYS.includes(p as any))
    if (permissions.length === 0) {
      return NextResponse.json({ error: 'Select at least one permission for this member.' }, { status: 400 })
    }
  }

  const member = await db.user.create({
    data: {
      name: String(b.name).trim(), email, phone: b.phone ? String(b.phone).trim() : null,
      passwordHash: bcrypt.hashSync(String(b.password), 10),
      role: 'ADMIN', permissions: permissions.join(','),
    },
  })
  await db.activityLog.create({
    data: {
      userId: user!.id, userName: user!.name, action: 'Team Member Added',
      detail: `${member.name} given ${permissions.join(', ')} permission${permissions.length > 1 ? 's' : ''}`,
    },
  })
  return NextResponse.json({
    member: { id: member.id, name: member.name, email: member.email, phone: member.phone, permissions, isFull: permissions.includes('full') },
  })
}
