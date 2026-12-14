import { sampleOfflineMetadata } from '@/entities/photo'
import {
  type AssetExif,
  formatAperture,
  formatCamera,
  formatFocalLength,
  formatGps,
  formatIso,
  formatShutter,
  readAssetExif,
  resolveFileType,
} from './asset-exif'

export type AssetFlag = 'none' | 'pick' | 'reject'

export interface AssetItem {
  id: string
  name: string
  url: string
  thumbUrl: string
  size: number
  fileType: string
  width: number
  height: number
  palette: string[]
  folder?: string
  relativePath: string
  libraryFolder?: string
  lastModified: number
  importedAt: number
  lastActivityAt?: number
  viewedAt?: number
  rating: number
  flag: AssetFlag
  description: string
  tags: string[]
  exif: AssetExif
}

function offlineAssetDetails(fileName: string, exif: AssetExif) {
  const metadata = sampleOfflineMetadata(fileName)
  if (!metadata) return { exif, rating: 0, description: '' }
  return {
    rating: metadata.rating,
    description: metadata.description,
    exif: {
      ...exif,
      camera: formatCamera(metadata.make, metadata.model),
      lens: metadata.lensModel,
      focalLength: formatFocalLength(`${metadata.focalLength35mm} mm`),
      aperture: formatAperture(String(metadata.fNumber)),
      shutter: formatShutter(String(metadata.exposureTime)),
      iso: formatIso(String(metadata.iso)),
      gps: formatGps(metadata.latitude, metadata.longitude),
      latitude: metadata.latitude,
      longitude: metadata.longitude,
    },
  }
}

function toHex(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0')
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function colorDistance(
  a: [number, number, number],
  b: [number, number, number],
): number {
  const dr = a[0] - b[0]
  const dg = a[1] - b[1]
  const db = a[2] - b[2]
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

function extractPalette(image: HTMLImageElement, count = 7): string[] {
  try {
    const size = 48
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return []

    ctx.drawImage(image, 0, 0, size, size)
    const { data } = ctx.getImageData(0, 0, size, size)

    const buckets = new Map<
      string,
      { r: number; g: number; b: number; weight: number }
    >()

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const key = `${Math.floor(r / 32)}-${Math.floor(g / 32)}-${Math.floor(b / 32)}`
      const existing = buckets.get(key)
      if (existing) {
        existing.r += r
        existing.g += g
        existing.b += b
        existing.weight += 1
      } else {
        buckets.set(key, { r, g, b, weight: 1 })
      }
    }

    const candidates = [...buckets.values()]
      .sort((a, b) => b.weight - a.weight)
      .map((entry): [number, number, number] => [
        entry.r / entry.weight,
        entry.g / entry.weight,
        entry.b / entry.weight,
      ])

    const picked: [number, number, number][] = []
    for (const candidate of candidates) {
      if (picked.length >= count) break
      if (picked.every((existing) => colorDistance(existing, candidate) > 38)) {
        picked.push(candidate)
      }
    }
    for (const candidate of candidates) {
      if (picked.length >= count) break
      if (!picked.includes(candidate)) picked.push(candidate)
    }

    return picked.slice(0, count).map(([r, g, b]) => rgbToHex(r, g, b))
  } catch {
    return []
  }
}

function decodeImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not decode image'))
    img.src = url
  })
}

function isImageFile(file: File): boolean {
  if (file.name.startsWith('._')) return false
  if (file.type.startsWith('image/')) return true
  return /\.(jpe?g|png|webp|gif|avif|heic|heif|bmp|tiff?)$/i.test(file.name)
}

function resolveFolder(
  file: File,
  sourcePath?: string,
): { folder?: string; relativePath: string } {
  const rel = sourcePath ?? file.webkitRelativePath
  if (rel?.includes('/')) {
    const segments = rel.split('/').filter(Boolean)
    return {
      folder: segments.length > 1 ? segments[segments.length - 2] : undefined,
      relativePath: rel,
    }
  }
  return { relativePath: file.name }
}

function createThumbnailUrl(
  image: HTMLImageElement,
  fallbackUrl: string,
  maxEdge = 640,
): Promise<string> {
  return new Promise((resolve) => {
    try {
      const { naturalWidth, naturalHeight } = image
      if (!naturalWidth || !naturalHeight) {
        resolve(fallbackUrl)
        return
      }
      const scale = Math.min(1, maxEdge / Math.max(naturalWidth, naturalHeight))
      if (scale >= 1) {
        resolve(fallbackUrl)
        return
      }
      const width = Math.max(1, Math.round(naturalWidth * scale))
      const height = Math.max(1, Math.round(naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(fallbackUrl)
        return
      }
      ctx.drawImage(image, 0, 0, width, height)
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(fallbackUrl)
            return
          }
          resolve(URL.createObjectURL(blob))
        },
        'image/jpeg',
        0.82,
      )
    } catch {
      resolve(fallbackUrl)
    }
  })
}

async function loadLocalAsset(
  file: File,
  importedAt: number,
  sourcePath?: string,
): Promise<AssetItem | null> {
  let url: string | undefined
  try {
    url = URL.createObjectURL(file)
    const [image, parsedExif] = await Promise.all([
      decodeImage(url),
      readAssetExif(file),
    ])
    const details = offlineAssetDetails(file.name, parsedExif)
    const thumbUrl = await createThumbnailUrl(image, url)
    const { folder, relativePath } = resolveFolder(file, sourcePath)

    return {
      id: crypto.randomUUID(),
      name: file.name,
      url,
      thumbUrl,
      size: file.size,
      fileType: resolveFileType(file.name, file.type),
      width: image.naturalWidth,
      height: image.naturalHeight,
      palette: extractPalette(image, 7),
      folder,
      relativePath,
      lastModified: file.lastModified,
      importedAt,
      rating: details.rating,
      flag: 'none',
      description: details.description,
      tags: [],
      exif: details.exif,
    }
  } catch {
    if (url) URL.revokeObjectURL(url)
    return null
  }
}

export async function loadLocalAssets(
  files: File[],
  paths: ReadonlyMap<File, string> | undefined,
  onProgress: (processed: number, total: number, asset?: AssetItem) => void,
) {
  // Equal import times preserve the batch order when sorting by newest first.
  const importedAt = Date.now()
  const photos = files.filter(isImageFile)
  const failed: string[] = []
  let processed = 0
  let next = 0

  async function worker() {
    while (next < photos.length) {
      const file = photos[next++]
      const asset = await loadLocalAsset(file, importedAt, paths?.get(file))
      if (!asset) failed.push(file.name)
      onProgress(++processed, photos.length, asset ?? undefined)
    }
  }

  if (photos.length) onProgress(0, photos.length)
  await Promise.all(Array.from({ length: Math.min(6, photos.length) }, worker))
  return { imported: photos.length - failed.length, failed }
}
