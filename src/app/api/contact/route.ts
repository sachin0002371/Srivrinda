import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST — contact form
export async function POST(req: NextRequest) {
  const b = await req.json()
  if (!b.name || !b.email || !b.message) {
    return NextResponse.json({ error: 'Name, email and message are required.' }, { status: 400 })
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(b.email))) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
  }
  await db.contactMessage.create({
    data: {
      name: String(b.name).trim(),
      email: String(b.email).toLowerCase().trim(),
      phone: b.phone ? String(b.phone).trim() : null,
      subject: b.subject ? String(b.subject).trim() : null,
      message: String(b.message).trim(),
    },
  })
  return NextResponse.json({ ok: true, message: 'Our team will reach out within 24 hours.' })
}
