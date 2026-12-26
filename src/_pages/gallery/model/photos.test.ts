import { describe, expect, it } from 'vitest'
import {
  distanceKm,
  type PublicPhoto,
  photosForCatalog,
  shuffleIds,
} from './photos'

function photo(id: string, extras: Partial<PublicPhoto> = {}): PublicPhoto {
  return {
    id,
    title: id,
    url: id,
    width: 100,
    height: 80,
    takenAt: extras.takenAt ?? 0,
    ...extras,
  }
}

describe('public photo catalogs', () => {
  const photos = [
    photo('new', { takenAt: 30 }),
    photo('old', { takenAt: 10 }),
    photo('here', { takenAt: 20, latitude: 25.04, longitude: 102.7 }),
    photo('away', { takenAt: 15, latitude: 31.2, longitude: 121.5 }),
  ]

  it('orders essential and recent photos by the time they were taken', () => {
    expect(photosForCatalog(photos, 'recent').map((item) => item.id)).toEqual([
      'new',
      'here',
      'away',
      'old',
    ])
  })

  it('keeps a shuffle order stable', () => {
    const order = shuffleIds(
      photos.map((item) => item.id),
      () => 0,
    )
    expect(
      photosForCatalog(photos, 'shuffle', { shuffleOrder: order }).map(
        (item) => item.id,
      ),
    ).toEqual(order)
  })

  it('sorts nearby photos by distance and leaves far photos for faraway', () => {
    const origin = { latitude: 25.04, longitude: 102.7 }
    expect(distanceKm(origin, 25.04, 102.7)).toBeLessThan(1)
    expect(
      photosForCatalog(photos, 'nearby', { origin }).map((item) => item.id),
    ).toEqual(['here', 'away'])
    expect(
      photosForCatalog(photos, 'faraway', { origin }).map((item) => item.id),
    ).toEqual(['away', 'new', 'old'])
  })
})
