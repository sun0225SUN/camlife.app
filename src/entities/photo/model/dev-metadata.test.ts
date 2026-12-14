import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { devPhotoMetadata } from './dev-metadata'

const stringFields = [
  'description',
  'make',
  'model',
  'lensModel',
  'country',
  'countryCode',
  'region',
  'city',
  'district',
  'fullAddress',
  'placeFormatted',
] as const

describe('dev photo metadata', () => {
  it('fills every attribute for a file name and stays stable', () => {
    const first = devPhotoMetadata('Scenery_2025-11-22.jpg')
    const second = devPhotoMetadata('Scenery_2025-11-22.jpg')
    expect(second).toEqual(first)
    for (const field of stringFields) {
      expect(first[field].trim().length).toBeGreaterThan(0)
    }
    expect(first.rating).toBeGreaterThanOrEqual(1)
    expect(first.rating).toBeLessThanOrEqual(5)
    expect(first.latitude).toBeGreaterThanOrEqual(-90)
    expect(first.latitude).toBeLessThanOrEqual(90)
    expect(first.longitude).toBeGreaterThanOrEqual(-180)
    expect(first.longitude).toBeLessThanOrEqual(180)
    expect(first.focalLength).toBeGreaterThan(0)
    expect(first.focalLength35mm).toBeGreaterThan(0)
    expect(first.fNumber).toBeGreaterThan(0)
    expect(first.iso).toBeGreaterThan(0)
    expect(first.exposureTime).toBeGreaterThan(0)
    expect(Number.isFinite(first.exposureCompensation)).toBe(true)
    expect(first.gpsAltitude).toBeGreaterThan(0)
  })

  it('gives the local mock photos distinct coordinates', () => {
    const directory = join(process.cwd(), '.dev-photos')
    const names = readdirSync(directory).filter((name) =>
      /\.jpe?g$/i.test(name),
    )
    expect(names.length).toBeGreaterThan(0)
    const points = new Set(
      names.map((name) => {
        const photo = devPhotoMetadata(name)
        return `${photo.latitude.toFixed(5)},${photo.longitude.toFixed(5)}`
      }),
    )
    expect(points.size).toBe(names.length)
  })
})
