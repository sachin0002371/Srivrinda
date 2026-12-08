import { NextResponse } from 'next/server'
import { ZipArchive } from 'archiver'
import { Readable } from 'stream'
import path from 'path'

export const runtime = 'nodejs'
export const maxDuration = 120

// GET /api/download/source — downloadable zip of the complete Sri Vrinda source code
export async function GET() {
  const root = process.cwd()
  const archive = new ZipArchive({ zlib: { level: 9 } })

  const dirs = ['src', 'prisma', 'public', 'db']
  const files = [
    'package.json', 'components.json', 'next.config.ts', 'tsconfig.json',
    'postcss.config.mjs', 'tailwind.config.ts', 'eslint.config.mjs', 'bun.lock',
    '.env.example', 'README.md', 'DEPLOYMENT.md', '.gitignore',
  ]

  archive.on('warning', (w) => console.warn('zip warning:', w.message))
  archive.on('error', (e) => console.error('zip error:', e))

  for (const dir of dirs) {
    try {
      archive.directory(path.join(/*turbopackIgnore: true*/ root, dir) + '/', dir)
    } catch { /* skip missing */ }
  }
  for (const file of files) {
    try {
      archive.file(path.join(/*turbopackIgnore: true*/ root, file), { name: file })
    } catch { /* skip missing */ }
  }

  const done = archive.finalize()
  const webStream = Readable.toWeb(archive) as ReadableStream

  // keep the finalization promise from being orphaned
  done.catch((e) => console.error('zip finalize error:', e))

  return new NextResponse(webStream, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="sri-vrinda-source-code.zip"',
      'Cache-Control': 'no-store',
    },
  })
}
