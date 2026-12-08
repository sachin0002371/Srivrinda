// Image storage: Cloudflare R2 (S3-compatible) when configured, local public/uploads otherwise.
// Configure via env: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET,
// R2_PUBLIC_URL (your custom subdomain e.g. https://cdn.srivrinda.com)
import { randomUUID } from 'crypto'
import { mkdir, writeFile } from 'fs/promises'
import path from 'path'

const configured = !!(
  process.env.R2_ACCOUNT_ID &&
  process.env.R2_ACCESS_KEY_ID &&
  process.env.R2_SECRET_ACCESS_KEY &&
  process.env.R2_BUCKET
)

export const storageMode: 'r2' | 'local' = configured ? 'r2' : 'local'

export interface StoredImage {
  url: string
  mode: 'r2' | 'local'
  key: string
}

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

export function isAllowedImage(mime: string) {
  return !!EXT_BY_MIME[mime]
}

export async function storeImage(buffer: Buffer, mime: string, folder = 'products'): Promise<StoredImage> {
  const ext = EXT_BY_MIME[mime]
  const key = `${folder}/${randomUUID()}.${ext}`

  if (storageMode === 'r2') {
    const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3')
    const s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    })
    await s3.send(new PutObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mime,
      CacheControl: 'public, max-age=31536000, immutable',
    }))
    const publicBase = (process.env.R2_PUBLIC_URL || `https://pub-${process.env.R2_BUCKET}.r2.dev`).replace(/\/$/, '')
    return { url: `${publicBase}/${key}`, mode: 'r2', key }
  }

  // local fallback (dev): write into public/uploads
  const dest = path.join(process.cwd(), 'public', key)
  await mkdir(path.dirname(dest), { recursive: true })
  await writeFile(dest, buffer)
  return { url: `/${key}`, mode: 'local', key }
}
