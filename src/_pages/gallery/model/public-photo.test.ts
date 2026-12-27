import { expect, it } from 'vitest'
import { publicPhotoFromRecord } from './public-photo'

it('uses the capture time and drops empty place text', () => {
  const photo = publicPhotoFromRecord({
    id: 'photo-1',
    title: '大理的蓝调时刻',
    description: '  ',
    url: 'https://files.camlife.app/files/a.jpg',
    compressedUrl: 'https://files.camlife.app/files/a_compressed.jpg',
    blurDataUrl: 'data:image/webp;base64,abc',
    width: 4096,
    height: 2304,
    rating: 5,
    make: 'NIKON CORPORATION',
    model: 'NIKON Z 5',
    lensModel: null,
    focalLength: 70,
    focalLength35mm: null,
    fNumber: 2.8,
    exposureTime: 0.005,
    exposureCompensation: null,
    iso: 400,
    dateTimeOriginal: '2024-09-09T11:44:17.000Z',
    createdAt: '2024-04-14T00:00:00.000Z',
    latitude: 25.6,
    longitude: 100.2,
    gpsAltitude: null,
    city: 'Dali',
    region: null,
    country: 'China',
    countryCode: 'CN',
    district: null,
    fullAddress: null,
    placeFormatted: null,
  })

  expect(photo.takenAt).toBe(Date.parse('2024-09-09T11:44:17.000Z'))
  expect(photo.description).toBeUndefined()
  expect(photo.city).toBe('Dali')
  expect(photo.width).toBe(4096)
  expect(photo.compressedUrl).toBe(
    'https://files.camlife.app/files/a_compressed.jpg',
  )
  expect(photo.blurDataUrl).toBe('data:image/webp;base64,abc')
})

it('drops an empty blur placeholder and a missing compressed url', () => {
  const photo = publicPhotoFromRecord({
    id: 'photo-2',
    title: 'Untitled',
    description: '',
    url: 'https://files.camlife.app/files/b.jpg',
    compressedUrl: '  ',
    blurDataUrl: '',
    width: null,
    height: null,
    rating: 0,
    make: null,
    model: null,
    lensModel: null,
    focalLength: null,
    focalLength35mm: null,
    fNumber: null,
    exposureTime: null,
    exposureCompensation: null,
    iso: null,
    dateTimeOriginal: null,
    createdAt: '2024-04-14T00:00:00.000Z',
    latitude: null,
    longitude: null,
    gpsAltitude: null,
    city: null,
    region: null,
    country: null,
    countryCode: null,
    district: null,
    fullAddress: null,
    placeFormatted: null,
  })

  expect(photo.compressedUrl).toBeUndefined()
  expect(photo.blurDataUrl).toBeUndefined()
})
