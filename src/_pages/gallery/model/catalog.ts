'use client'

import ExifReader, { type ExpandedTags } from 'exifreader'
import { create } from 'zustand'
import { filesFromDevPhotoForm, sampleOfflineMetadata } from '@/entities/photo'
import {
  type GalleryCatalog,
  type PhotoOrigin,
  type PublicPhoto,
  photosForCatalog,
  shuffleIds,
} from './photos'

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

interface GalleryState {
  status: LoadStatus
  photos: PublicPhoto[]
  origin: PhotoOrigin | null
  shuffleOrder: string[]
  load: () => Promise<void>
  setOrigin: (origin: PhotoOrigin | null) => void
}

function tagText(tag: unknown) {
  if (!tag || typeof tag !== 'object') return undefined
  const description = (tag as { description?: unknown }).description
  if (typeof description === 'string' && description.trim())
    return description.trim()
  const value = (tag as { value?: unknown }).value
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return undefined
}

function tagNumber(tag: unknown) {
  if (!tag || typeof tag !== 'object') return undefined
  const record = tag as { description?: unknown; value?: unknown }
  const raw = Array.isArray(record.value) ? record.value[0] : record.value
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  if (
    typeof record.description === 'number' &&
    Number.isFinite(record.description)
  ) {
    return record.description
  }
  return undefined
}

function takenAtFromExif(raw: string | undefined, fallback: number) {
  if (!raw) return fallback
  const match = raw.match(
    /(\d{4})[:\-/](\d{2})[:\-/](\d{2})(?:[ T](\d{2}):(\d{2}))?/,
  )
  if (!match) return fallback
  const time = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4] ?? 0),
    Number(match[5] ?? 0),
  )
  return Number.isNaN(time) ? fallback : time
}

function readExif(tags: ExpandedTags, fallbackTime: number) {
  const exif = tags.exif ?? {}
  const latitude = tags.gps?.Latitude
  const longitude = tags.gps?.Longitude
  const dateTaken =
    tagText(exif.DateTimeOriginal) ??
    tagText(exif.DateTimeDigitized) ??
    tagText(exif.DateTime)
  return {
    model: tagText(exif.Model),
    lensModel: tagText(exif.LensModel) ?? tagText(exif.Lens),
    focalLength35mm:
      tagNumber(exif.FocalLengthIn35mmFilm) ?? tagNumber(exif.FocalLength),
    fNumber: tagNumber(exif.FNumber),
    exposureTime: tagNumber(exif.ExposureTime),
    iso: tagNumber(exif.ISOSpeedRatings),
    dateTimeOriginal: dateTaken,
    takenAt: takenAtFromExif(dateTaken, fallbackTime),
    latitude: typeof latitude === 'number' ? latitude : undefined,
    longitude: typeof longitude === 'number' ? longitude : undefined,
  }
}

function measure(url: string) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image()
    image.onload = () =>
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    image.onerror = () => reject(new Error('Could not decode image'))
    image.src = url
  })
}

async function readPhoto(file: File): Promise<PublicPhoto | null> {
  const url = URL.createObjectURL(file)
  try {
    const [size, tags] = await Promise.all([
      measure(url),
      file
        .arrayBuffer()
        .then((buffer) => ExifReader.load(buffer, { expanded: true })),
    ])
    const exif = readExif(tags, file.lastModified)
    const sample = sampleOfflineMetadata(file.name)
    return {
      id: file.name,
      title: file.name.replace(/\.[^.]+$/, '').replaceAll('_', ' '),
      url,
      width: size.width,
      height: size.height,
      description: sample?.description,
      rating: sample?.rating,
      make: sample?.make,
      model: sample?.model ?? exif.model,
      lensModel: sample?.lensModel ?? exif.lensModel,
      focalLength: sample?.focalLength,
      focalLength35mm: sample?.focalLength35mm ?? exif.focalLength35mm,
      fNumber: sample?.fNumber ?? exif.fNumber,
      exposureTime: sample?.exposureTime ?? exif.exposureTime,
      exposureCompensation: sample?.exposureCompensation,
      iso: sample?.iso ?? exif.iso,
      dateTimeOriginal: exif.dateTimeOriginal,
      takenAt: exif.takenAt,
      latitude: sample?.latitude ?? exif.latitude,
      longitude: sample?.longitude ?? exif.longitude,
      gpsAltitude: sample?.gpsAltitude,
      city: sample?.city,
      region: sample?.region,
      country: sample?.country,
      countryCode: sample?.countryCode,
      district: sample?.district,
      fullAddress: sample?.fullAddress,
      placeFormatted: sample?.placeFormatted,
    }
  } catch {
    URL.revokeObjectURL(url)
    return null
  }
}

async function loadDevPhotos() {
  const response = await fetch('/api/dev-photos')
  if (!response.ok) return []
  const files = filesFromDevPhotoForm(await response.formData())
  const photos: PublicPhoto[] = []
  let next = 0
  async function worker() {
    while (next < files.length) {
      const file = files[next]
      next += 1
      if (!file) continue
      const photo = await readPhoto(file)
      if (photo) photos.push(photo)
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(6, files.length) }, () => worker()),
  )
  return photos
}

export const useGalleryCatalog = create<GalleryState>((set, get) => ({
  status: 'idle',
  photos: [],
  origin: null,
  shuffleOrder: [],
  setOrigin: (origin) => set({ origin }),
  load: async () => {
    if (get().status !== 'idle') return
    set({ status: 'loading' })
    try {
      const photos = await loadDevPhotos()
      set({
        photos,
        shuffleOrder: shuffleIds(photos.map((photo) => photo.id)),
        status: 'ready',
      })
    } catch {
      set({ status: 'error' })
    }
  },
}))

export function useCatalogPhotos(catalog: GalleryCatalog) {
  const photos = useGalleryCatalog((state) => state.photos)
  const origin = useGalleryCatalog((state) => state.origin)
  const shuffleOrder = useGalleryCatalog((state) => state.shuffleOrder)
  return photosForCatalog(photos, catalog, { origin, shuffleOrder })
}
