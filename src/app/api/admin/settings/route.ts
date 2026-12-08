import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hasPerm } from '@/lib/auth'
import { razorpayConfigured } from '@/lib/razorpay'
import { storageMode } from '@/lib/storage'

// GET — store settings + integration status
export async function GET() {
  const user = await getSessionUser()
  if (!hasPerm(user, 'settings')) return NextResponse.json({ error: 'Settings permission required.' }, { status: 403 })
  const settings = await db.setting.findMany()
  const map: Record<string, string> = {}
  for (const s of settings) map[s.key] = s.value
  return NextResponse.json({
    settings: map,
    integrations: {
      razorpay: razorpayConfigured ? 'connected' : 'demo-mode',
      storage: storageMode === 'r2' ? 'cloudflare-r2' : 'local-fallback',
      database: 'sqlite (dev) — switch to postgres for Vercel production',
    },
  })
}

// PATCH — update settings { key: value }
export async function PATCH(req: NextRequest) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'settings')) return NextResponse.json({ error: 'Settings permission required.' }, { status: 403 })
  const body = await req.json()
  const allowedKeys = ['store_name', 'store_tagline', 'support_email', 'support_phone', 'whatsapp', 'address', 'free_shipping_above', 'flat_shipping', 'instagram', 'announcement']
  for (const [key, value] of Object.entries(body)) {
    if (!allowedKeys.includes(key)) continue
    const exists = await db.setting.findUnique({ where: { key } })
    if (exists) await db.setting.update({ where: { key }, data: { value: String(value) } })
    else await db.setting.create({ data: { key, value: String(value) } })
  }
  await db.activityLog.create({
    data: { userId: user!.id, userName: user!.name, action: 'Settings Update', detail: 'Store settings updated' },
  })
  return NextResponse.json({ ok: true })
}
