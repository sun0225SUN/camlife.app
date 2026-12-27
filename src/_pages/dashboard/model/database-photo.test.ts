import { expect, it } from 'vitest'
import { databasePhotoToAsset } from './database-photo'
import {
  getActivityYear,
  getActivityYears,
  getPhotoContributions,
  groupPhotosByActivityDate,
} from './photo-activity'

const photo = {
  id: 'photo-1',
  categoryId: 'featured',
  categoryName: '精选',
  url: 'https://files.example/photo.jpg',
  fileName: 'Harbor.jpg',
  fileSize: 1200,
  title: 'Harbor',
  description: '',
  rating: 0,
  isFavorite: false,
  visibility: 'private',
  compressedUrl: null,
  width: 3000,
  height: 2000,
  aspectRatio: 1.5,
  make: 'Nikon',
  model: 'Z 5',
  lensModel: 'NIKKOR Z 24-70mm',
  focalLength: 50,
  fNumber: 2.8,
  iso: 400,
  exposureTime: 0.01,
  latitude: null,
  longitude: null,
  dateTimeOriginal: new Date('2024-06-02T18:30:00.000Z'),
  createdAt: new Date('2026-12-01T08:00:00.000Z'),
  updatedAt: new Date('2026-12-01T08:00:00.000Z'),
}

it('maps stored photos into one featured album while retaining capture metadata', () => {
  expect(databasePhotoToAsset(photo)).toMatchObject({
    id: 'photo-1',
    name: 'Harbor.jpg',
    title: 'Harbor',
    url: photo.url,
    size: 1200,
    folder: '精选',
    relativePath: '精选/Harbor.jpg',
    libraryFolder: '精选',
    databaseCategoryId: 'featured',
    importedAt: photo.createdAt.getTime(),
    exif: {
      camera: 'Nikon Z 5',
      lens: 'NIKKOR Z 24-70mm',
      dateTaken: '2024-06-02 18:30',
    },
  })
})

it('leaves unclassified stored photos at the library root', () => {
  expect(
    databasePhotoToAsset({ ...photo, categoryId: null, categoryName: null }),
  ).toMatchObject({
    relativePath: 'Harbor.jpg',
    folder: undefined,
    libraryFolder: undefined,
    databaseCategoryId: null,
  })
})

it('builds activity from capture dates and falls back to the newest photo year', () => {
  const asset = databasePhotoToAsset(photo)
  const year = getActivityYear([asset], 2026)

  expect(year).toBe(2024)
  expect(getPhotoContributions([asset], year)).toEqual([
    { date: '2024-06-02', count: 1 },
  ])
  expect(getActivityYears([asset], 2026)).toEqual([2026, 2024])
  expect(groupPhotosByActivityDate([asset]).get('2024-06-02')).toEqual([asset])
})
