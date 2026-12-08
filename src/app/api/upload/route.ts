import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser, hasPerm } from '@/lib/auth'
import { storeImage, storageMode, isAllowedImage } from '@/lib/storage'

export const runtime = 'nodejs'
export const maxDuration = 60

// POST /api/upload — admin image upload (Cloudflare R2 with local dev fallback)
export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!hasPerm(user, 'products')) {
    return NextResponse.json({ error: 'You do not have permission to upload images.' }, { status: 403 })
  }
  try {
    const form = await req.formData()
    const file = form.get('file')
    if (!(file instanceof File)) return NextResponse.json({ error: 'No file received.' }, { status: 400 })
    if (!isAllowedImage(file.type)) return NextResponse.json({ error: 'Only JPG, PNG, WebP or GIF images are allowed.' }, { status: 400 })
    if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: 'Image must be under 10MB.' }, { status: 400 })

    const buffer = Buffer.from(await file.arrayBuffer())
    const stored = await storeImage(buffer, file.type, (form.get('folder') as string) || 'products')

    await db_logUpload(user!.id, user!.name, file.size, stored.mode)

    return NextResponse.json({ url: stored.url, mode: stored.mode, key: stored.key })
  } catch (e) {
    console.error('upload error', e)
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 500 })
  }
}

async function db_logUpload(userId: string, userName: string | null, size: number, mode: string) {
  try {
    const { db } = await import('@/lib/db')
    await db.activityLog.create({
      data: {
        userId, userName,
        action: 'Image Upload',
        detail: `${Math.round(size / 1024)}KB uploaded to ${mode === 'r2' ? 'Cloudflare R2 CDN' : 'local storage'}`,
      },
    })
  } catch {}
}

export async function GET() {
  return NextResponse.json({ mode: storageMode })
}
