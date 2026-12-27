export type GalleryCatalog =
  'essential' | 'recent' | 'shuffle' | 'nearby' | 'faraway'

export interface PublicPhoto {
  id: string
  title: string
  description?: string
  url: string
  compressedUrl?: string
  blurDataUrl?: string
  width: number
  height: number
  rating?: number
  make?: string
  model?: string
  lensModel?: string
  focalLength?: number
  focalLength35mm?: number
  fNumber?: number
  exposureTime?: number
  exposureCompensation?: number
  iso?: number
  dateTimeOriginal?: string
  takenAt: number
  latitude?: number
  longitude?: number
  gpsAltitude?: number
  city?: string
  region?: string
  country?: string
  countryCode?: string
  district?: string
  fullAddress?: string
  placeFormatted?: string
}

export interface PhotoOrigin {
  latitude: number
  longitude: number
}

const farawayKm = 100

export function distanceKm(
  from: PhotoOrigin,
  latitude: number,
  longitude: number,
) {
  const toRad = (value: number) => (value * Math.PI) / 180
  const dLat = toRad(latitude - from.latitude)
  const dLng = toRad(longitude - from.longitude)
  const lat1 = toRad(from.latitude)
  const lat2 = toRad(latitude)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)))
}

function byNewest(a: PublicPhoto, b: PublicPhoto) {
  return b.takenAt - a.takenAt || a.title.localeCompare(b.title)
}

function hasGps(photo: PublicPhoto): photo is PublicPhoto & {
  latitude: number
  longitude: number
} {
  return (
    typeof photo.latitude === 'number' &&
    Number.isFinite(photo.latitude) &&
    typeof photo.longitude === 'number' &&
    Number.isFinite(photo.longitude)
  )
}

export function photosForCatalog(
  photos: readonly PublicPhoto[],
  catalog: GalleryCatalog,
  options: {
    origin?: PhotoOrigin | null
    shuffleOrder?: readonly string[]
  } = {},
) {
  if (catalog === 'shuffle') {
    const order = new Map(options.shuffleOrder?.map((id, index) => [id, index]))
    return [...photos].sort(
      (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
    )
  }

  if (catalog === 'essential' || catalog === 'recent') {
    return [...photos].sort(byNewest)
  }

  const origin = options.origin
  const located = photos.filter(hasGps)
  if (catalog === 'nearby') {
    if (!origin) return [...located].sort(byNewest)
    return [...located].sort(
      (a, b) =>
        distanceKm(origin, a.latitude, a.longitude) -
        distanceKm(origin, b.latitude, b.longitude),
    )
  }

  const withoutGps = photos.filter((photo) => !hasGps(photo))
  if (!origin) return [...withoutGps].sort(byNewest)
  const distant = located
    .filter(
      (photo) =>
        distanceKm(origin, photo.latitude, photo.longitude) >= farawayKm,
    )
    .sort(
      (a, b) =>
        distanceKm(origin, b.latitude, b.longitude) -
        distanceKm(origin, a.latitude, a.longitude),
    )
  return [...distant, ...[...withoutGps].sort(byNewest)]
}

export function shuffleIds(ids: readonly string[], random = Math.random) {
  const order = [...ids]
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1))
    const current = order[index]
    order[index] = order[swap] ?? current
    order[swap] = current
  }
  return order
}
