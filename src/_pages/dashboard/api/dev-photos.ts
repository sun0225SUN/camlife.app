import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'

/** Development-only read of `.dev-photos`. See the offline library in docs/agent/architecture.md. */
export async function getDevPhotos() {
  if (process.env.NODE_ENV !== 'development')
    return new Response(null, { status: 404 })
  const directory = join(process.cwd(), '.dev-photos')
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    (error) => {
      if (error.code === 'ENOENT') return []
      throw error
    },
  )
  const photos = new FormData()
  for (const entry of entries) {
    if (
      !entry.isFile() ||
      entry.name.startsWith('.') ||
      !/\.(jpe?g|png|webp|gif|avif|heic|heif|bmp|tiff?)$/i.test(entry.name)
    )
      continue
    const path = join(directory, entry.name)
    const metadata = await stat(path)
    photos.append(
      String(Math.trunc(metadata.mtimeMs)),
      new Blob([await readFile(path)]),
      entry.name,
    )
  }
  return new Response(photos, { headers: { 'Cache-Control': 'no-store' } })
}
