import { expect, it } from 'vitest'
import { photoRecordFromTags } from './upload-record'

it('reads camera, exposure, and capture time from expanded tags', () => {
  const record = photoRecordFromTags(
    'Harbor.JPG',
    {
      exif: {
        Make: { description: 'NIKON CORPORATION' },
        Model: { description: 'NIKON Z 5' },
        LensModel: { description: 'NIKKOR Z 24-70mm' },
        FocalLength: { value: [70, 1] },
        FNumber: { value: [28, 10] },
        ExposureTime: { value: [1, 200] },
        ISOSpeedRatings: { value: 400 },
        DateTimeOriginal: { description: '2024:06:02 18:30:00' },
      },
      gps: { Latitude: 31.2, Longitude: 121.5, Altitude: { value: [12, 1] } },
    },
    { width: 4000, height: 2000 },
  )

  expect(record).toMatchObject({
    title: 'Harbor',
    width: 4000,
    height: 2000,
    aspectRatio: 2,
    make: 'NIKON CORPORATION',
    model: 'NIKON Z 5',
    lensModel: 'NIKKOR Z 24-70mm',
    focalLength: 70,
    fNumber: 2.8,
    exposureTime: 0.005,
    iso: 400,
    latitude: 31.2,
    longitude: 121.5,
    gpsAltitude: 12,
  })
  expect(record.dateTimeOriginal?.toISOString()).toBe(
    '2024-06-02T18:30:00.000Z',
  )
})
