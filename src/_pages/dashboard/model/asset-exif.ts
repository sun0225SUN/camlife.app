import ExifReader, { type ExpandedTags } from 'exifreader'

export interface AssetExif {
  camera?: string
  lens?: string
  focalLength?: string
  aperture?: string
  shutter?: string
  iso?: string
  dateTaken?: string
  software?: string
  gps?: string
  latitude?: number
  longitude?: number
}

function tagNumber(tag: unknown): number | undefined {
  if (!tag || typeof tag !== 'object') return undefined
  const val = (tag as { value?: unknown }).value
  if (typeof val === 'number' && Number.isFinite(val)) return val
  if (
    Array.isArray(val) &&
    val.length === 2 &&
    typeof val[0] === 'number' &&
    typeof val[1] === 'number' &&
    val[1] !== 0
  ) {
    return val[0] / val[1]
  }
  if (Array.isArray(val) && Array.isArray(val[0]) && val[0].length === 2) {
    const [num, den] = val[0]
    if (typeof num === 'number' && typeof den === 'number' && den !== 0) {
      return num / den
    }
  }
  return undefined
}

function tagText(tag: unknown): string | undefined {
  if (!tag || typeof tag !== 'object') return undefined
  const desc = (tag as { description?: unknown }).description
  if (typeof desc === 'string' && desc.trim()) return desc.trim()
  const val = (tag as { value?: unknown }).value
  if (typeof val === 'string' && val.trim()) return val.trim()
  const num = tagNumber(tag)
  if (num !== undefined) return String(num)
  return undefined
}

export function formatCamera(
  make?: string,
  model?: string,
): string | undefined {
  const cleanMake = make
    ?.replace(
      /\b(CORPORATION|CORP\.?|INC\.?|CO\.?,?\s*LTD\.?|CAMERA\s+AG|IMAGING)\b/gi,
      '',
    )
    .replace(/\s+/g, ' ')
    .trim()
  const cleanModel = model?.replace(/\s+/g, ' ').trim()

  if (!cleanMake && !cleanModel) return undefined
  if (!cleanMake) return cleanModel
  if (!cleanModel) return cleanMake

  const firstWord = cleanMake.split(' ')[0]?.toLowerCase() ?? ''
  if (firstWord && cleanModel.toLowerCase().startsWith(firstWord)) {
    return cleanModel
  }
  return `${cleanMake} ${cleanModel}`
}

export function formatFocalLength(raw?: string): string | undefined {
  if (!raw) return undefined
  const match = raw.match(/(\d+(?:\.\d+)?)/)
  if (!match) return undefined
  const num = Number.parseFloat(match[1])
  if (!Number.isFinite(num) || num <= 0) return undefined
  const rounded = Number.isInteger(num) ? String(num) : String(Math.round(num))
  return `${rounded} mm`
}

export function formatAperture(raw?: string): string | undefined {
  if (!raw) return undefined
  const match = raw.match(/(\d+(?:\.\d+)?)/)
  if (!match) return undefined
  const num = Number.parseFloat(match[1])
  if (!Number.isFinite(num) || num <= 0) return undefined
  const formatted = Number.isInteger(num)
    ? String(num)
    : String(Number(num.toFixed(1)))
  return `f/${formatted}`
}

export function formatShutter(raw?: string): string | undefined {
  if (!raw) return undefined
  const trimmed = raw.replace(/\s*s(ec)?$/i, '').trim()
  if (!trimmed) return undefined
  if (trimmed.includes('/')) {
    return `${trimmed}s`
  }
  const num = Number.parseFloat(trimmed)
  if (!Number.isFinite(num) || num <= 0) return undefined
  if (num < 1) {
    const denom = Math.round(1 / num)
    return denom > 1 ? `1/${denom}s` : `${num}s`
  }
  return `${Number(num.toFixed(1))}s`
}

export function formatIso(raw?: string): string | undefined {
  if (!raw) return undefined
  const match = raw.match(/(\d+)/)
  if (!match) return undefined
  return `ISO ${match[1]}`
}

export function formatDateTime(raw?: string): string | undefined {
  if (!raw) return undefined
  const match = raw.match(
    /(\d{4})[:\-/](\d{2})[:\-/](\d{2})(?:[ T](\d{2}):(\d{2}))?/,
  )
  if (!match) return undefined
  const datePart = `${match[1]}-${match[2]}-${match[3]}`
  return match[4] && match[5] ? `${datePart} ${match[4]}:${match[5]}` : datePart
}

export function formatGps(
  latitude?: number,
  longitude?: number,
): string | undefined {
  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return undefined
  }
  const latDir = latitude >= 0 ? 'N' : 'S'
  const lonDir = longitude >= 0 ? 'E' : 'W'
  return `${Math.abs(latitude).toFixed(4)}°${latDir}, ${Math.abs(longitude).toFixed(4)}°${lonDir}`
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function formatDimensions(width: number, height: number): string {
  if (width <= 0 || height <= 0) return '—'
  return `${width} × ${height}`
}

export function resolveFileType(fileName: string, mimeType?: string): string {
  const ext = fileName.split('.').pop()?.trim().toUpperCase()
  if (ext && ext !== fileName.toUpperCase() && ext.length <= 5) {
    return ext === 'JPEG' ? 'JPG' : ext
  }
  const mimeSub = mimeType?.split('/')[1]?.toUpperCase()
  if (mimeSub) {
    return mimeSub === 'JPEG' ? 'JPG' : mimeSub
  }
  return 'IMG'
}

export function parseAssetExifTags(tags: ExpandedTags): AssetExif {
  const exif = tags.exif ?? {}
  const gps = tags.gps

  const camera = formatCamera(tagText(exif.Make), tagText(exif.Model))
  const lens = tagText(exif.LensModel) ?? tagText(exif.Lens)
  const focalLength =
    formatFocalLength(tagText(exif.FocalLength)) ??
    formatFocalLength(tagText(exif.FocalLengthIn35mmFilm))
  const aperture = formatAperture(tagText(exif.FNumber))
  const shutter = formatShutter(tagText(exif.ExposureTime))
  const iso = formatIso(
    tagText(exif.ISOSpeedRatings) ??
      tagText((exif as Record<string, unknown>).PhotographicSensitivity),
  )
  const dateTaken = formatDateTime(
    tagText(exif.DateTimeOriginal) ??
      tagText(exif.DateTimeDigitized) ??
      tagText(exif.DateTime),
  )
  const software = tagText(exif.Software)
  const gpsText = formatGps(gps?.Latitude, gps?.Longitude)

  const result: AssetExif = {}
  if (camera) result.camera = camera
  if (lens) result.lens = lens
  if (focalLength) result.focalLength = focalLength
  if (aperture) result.aperture = aperture
  if (shutter) result.shutter = shutter
  if (iso) result.iso = iso
  if (dateTaken) result.dateTaken = dateTaken
  if (software) result.software = software
  if (gpsText) result.gps = gpsText
  if (
    typeof gps?.Latitude === 'number' &&
    Number.isFinite(gps.Latitude) &&
    typeof gps?.Longitude === 'number' &&
    Number.isFinite(gps.Longitude)
  ) {
    result.latitude = gps.Latitude
    result.longitude = gps.Longitude
  }

  return result
}

export async function readAssetExif(file: File): Promise<AssetExif> {
  try {
    const buffer = await file.arrayBuffer()
    const tags = ExifReader.load(buffer, { expanded: true })
    return parseAssetExifTags(tags)
  } catch {
    return {}
  }
}
