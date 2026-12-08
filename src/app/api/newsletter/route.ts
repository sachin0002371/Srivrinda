import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST — newsletter subscribe
export async function POST(req: NextRequest) {
  const { email } = await req.json()
  const normalized = String(email || '').toLowerCase().trim()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
  }
  const existing = await db.newsletterSubscriber.findUnique({ where: { email: normalized } })
  if (existing) return NextResponse.json({ ok: true, message: 'You are already on the list.' })
  await db.newsletterSubscriber.create({ data: { email: normalized } })
  return NextResponse.json({ ok: true, message: 'Welcome to the Sri Vrinda circle.' })
}
