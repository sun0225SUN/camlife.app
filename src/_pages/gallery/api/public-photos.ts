import 'server-only'

import { sql } from 'drizzle-orm'
import { db } from '@/shared/db'
import { publicPhotoFromRecord, type StoredPhoto } from '../model/public-photo'

interface PhotoRow {
  id: string
  title: string
  description: string
  url: string
  compressed_url: string | null
  blur_data_url: string | null
  width: number | null
  height: number | null
  rating: number
  make: string | null
  model: string | null
  lens_model: string | null
  focal_length: number | null
  focal_length_35mm: number | null
  f_number: number | null
  exposure_time: number | null
  exposure_compensation: number | null
  iso: number | null
  datetime_original: Date | string | null
  created_at: Date | string
  latitude: number | null
  longitude: number | null
  gps_altitude: number | null
  city: string | null
  region: string | null
  country: string | null
  country_code: string | null
  district: string | null
  full_address: string | null
  place_formatted: string | null
}

function storedPhoto(row: PhotoRow): StoredPhoto {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    url: row.url,
    compressedUrl: row.compressed_url,
    blurDataUrl: row.blur_data_url ?? '',
    width: row.width,
    height: row.height,
    rating: row.rating,
    make: row.make,
    model: row.model,
    lensModel: row.lens_model,
    focalLength: row.focal_length,
    focalLength35mm: row.focal_length_35mm,
    fNumber: row.f_number,
    exposureTime: row.exposure_time,
    exposureCompensation: row.exposure_compensation,
    iso: row.iso,
    dateTimeOriginal: row.datetime_original,
    createdAt: row.created_at,
    latitude: row.latitude,
    longitude: row.longitude,
    gpsAltitude: row.gps_altitude,
    city: row.city,
    region: row.region,
    country: row.country,
    countryCode: row.country_code,
    district: row.district,
    fullAddress: row.full_address,
    placeFormatted: row.place_formatted,
  }
}

export async function listPublicPhotos() {
  const rows = await db.execute(
    sql`select * from photos where visibility = 'public'`,
  )
  return [...rows].map((row) =>
    publicPhotoFromRecord(storedPhoto(row as unknown as PhotoRow)),
  )
}
