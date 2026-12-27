import type { PublicPhoto } from './photos'

export interface StoredPhoto {
  id: string
  title: string
  description: string
  url: string
  compressedUrl: string | null
  blurDataUrl: string
  width: number | null
  height: number | null
  rating: number
  make: string | null
  model: string | null
  lensModel: string | null
  focalLength: number | null
  focalLength35mm: number | null
  fNumber: number | null
  exposureTime: number | null
  exposureCompensation: number | null
  iso: number | null
  dateTimeOriginal: Date | string | null
  createdAt: Date | string
  latitude: number | null
  longitude: number | null
  gpsAltitude: number | null
  city: string | null
  region: string | null
  country: string | null
  countryCode: string | null
  district: string | null
  fullAddress: string | null
  placeFormatted: string | null
}

function time(value: Date | string | null | undefined) {
  if (!value) return undefined
  const date = value instanceof Date ? value : new Date(value)
  const millis = date.getTime()
  return Number.isNaN(millis) ? undefined : millis
}

function text(value: string | null | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

export function publicPhotoFromRecord(row: StoredPhoto): PublicPhoto {
  const takenAt = time(row.dateTimeOriginal) ?? time(row.createdAt) ?? 0
  return {
    id: row.id,
    title: row.title,
    description: text(row.description),
    url: row.url,
    compressedUrl: text(row.compressedUrl),
    blurDataUrl: text(row.blurDataUrl),
    width: row.width && row.width > 0 ? row.width : 3,
    height: row.height && row.height > 0 ? row.height : 2,
    rating: row.rating,
    make: text(row.make),
    model: text(row.model),
    lensModel: text(row.lensModel),
    focalLength: row.focalLength ?? undefined,
    focalLength35mm: row.focalLength35mm ?? undefined,
    fNumber: row.fNumber ?? undefined,
    exposureTime: row.exposureTime ?? undefined,
    exposureCompensation: row.exposureCompensation ?? undefined,
    iso: row.iso ?? undefined,
    dateTimeOriginal:
      typeof row.dateTimeOriginal === 'string'
        ? row.dateTimeOriginal
        : row.dateTimeOriginal?.toISOString(),
    takenAt,
    latitude: row.latitude ?? undefined,
    longitude: row.longitude ?? undefined,
    gpsAltitude: row.gpsAltitude ?? undefined,
    city: text(row.city),
    region: text(row.region),
    country: text(row.country),
    countryCode: text(row.countryCode),
    district: text(row.district),
    fullAddress: text(row.fullAddress),
    placeFormatted: text(row.placeFormatted),
  }
}
