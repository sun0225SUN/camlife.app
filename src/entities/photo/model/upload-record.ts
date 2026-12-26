import ExifReader from 'exifreader'

interface LooseTags {
  exif?: Record<string, unknown>
  gps?: {
    Latitude?: number
    Longitude?: number
    Altitude?: unknown
  }
}

export interface UploadedPhotoRecord {
  title: string
  width?: number
  height?: number
  aspectRatio?: number
  make?: string
  model?: string
  lensModel?: string
  focalLength?: number
  focalLength35mm?: number
  fNumber?: number
  iso?: number
  exposureTime?: number
  latitude?: number
  longitude?: number
  gpsAltitude?: number
  dateTimeOriginal?: Date
}

function tagText(tag: unknown) {
  if (!tag || typeof tag !== 'object') return undefined
  const description = (tag as { description?: unknown }).description
  if (typeof description === 'string' && description.trim()) return description
  const value = (tag as { value?: unknown }).value
  if (typeof value === 'string' && value.trim()) return value
  return undefined
}

function tagNumber(tag: unknown) {
  if (!tag || typeof tag !== 'object') return undefined
  const record = tag as { description?: unknown; value?: unknown }
  if (
    typeof record.description === 'number' &&
    Number.isFinite(record.description)
  ) {
    return record.description
  }
  if (Array.isArray(record.value) && record.value.length >= 2) {
    const numerator = Number(record.value[0])
    const denominator = Number(record.value[1])
    if (Number.isFinite(numerator) && denominator)
      return numerator / denominator
  }
  if (typeof record.value === 'number' && Number.isFinite(record.value)) {
    return record.value
  }
  return undefined
}

function exifDate(raw: string | undefined) {
  if (!raw) return undefined
  const match = raw.match(
    /(\d{4})[:\-/](\d{2})[:\-/](\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/,
  )
  if (!match) return undefined
  const date = new Date(
    Date.UTC(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      Number(match[4] ?? 0),
      Number(match[5] ?? 0),
      Number(match[6] ?? 0),
    ),
  )
  return Number.isNaN(date.getTime()) ? undefined : date
}

function finite(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

export function photoRecordFromTags(
  fileName: string,
  tags: LooseTags,
  dimensions?: { width?: number; height?: number },
): UploadedPhotoRecord {
  const exif = tags.exif ?? {}
  const width = dimensions?.width
  const height = dimensions?.height
  const title = fileName.replace(/\.[^.]+$/, '') || fileName
  return {
    title,
    width,
    height,
    aspectRatio: width && height ? width / height : undefined,
    make: tagText(exif.Make),
    model: tagText(exif.Model),
    lensModel: tagText(exif.LensModel) ?? tagText(exif.Lens),
    focalLength: tagNumber(exif.FocalLength),
    focalLength35mm: tagNumber(exif.FocalLengthIn35mmFilm),
    fNumber: tagNumber(exif.FNumber),
    iso: tagNumber(exif.ISOSpeedRatings),
    exposureTime: tagNumber(exif.ExposureTime),
    latitude: finite(tags.gps?.Latitude),
    longitude: finite(tags.gps?.Longitude),
    gpsAltitude: tagNumber(tags.gps?.Altitude),
    dateTimeOriginal: exifDate(
      tagText(exif.DateTimeOriginal) ??
        tagText(exif.DateTimeDigitized) ??
        tagText(exif.DateTime),
    ),
  }
}

async function readDimensions(file: File) {
  if (typeof createImageBitmap !== 'function') return {}
  try {
    const bitmap = await createImageBitmap(file)
    const size = { width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return size
  } catch {
    return {}
  }
}

export async function readUploadedPhoto(file: File) {
  const dimensions = await readDimensions(file)
  try {
    const tags = ExifReader.load(await file.arrayBuffer(), { expanded: true })
    return photoRecordFromTags(file.name, tags as LooseTags, dimensions)
  } catch {
    return photoRecordFromTags(file.name, {}, dimensions)
  }
}
