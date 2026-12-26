import { expect, it } from 'vitest'
import { publicPhotoFromRecord } from './public-photo'

it('uses the capture time and drops empty place text', () => {
  const photo = publicPhotoFromRecord({
    id: 'photo-1',
    title: '大理的蓝调时刻',
    description: '  ',
    url: 'https://files.camlife.app/files/a.jpg',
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
})
