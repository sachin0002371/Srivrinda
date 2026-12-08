import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, isAdmin } from '@/lib/auth'

// GET /api/admin/activity — recent activity across admin actions
export async function GET(req: NextRequest) {
  const user = await getSessionUser()
  if (!isAdmin(user)) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
  const limit = Math.min(50, parseInt(req.nextUrl.searchParams.get('limit') || '20'))
  const logs = await db.activityLog.findMany({ orderBy: { createdAt: 'desc' }, take: limit })
  return NextResponse.json({
    logs: logs.map(l => ({
      id: l.id, action: l.action, detail: l.detail, userName: l.userName,
      createdAt: l.createdAt.toISOString(),
    })),
  })
}
