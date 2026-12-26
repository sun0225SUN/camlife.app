import { describe, expect, it } from 'vitest'
import { galleryPageSize, nextGalleryPageCount } from './scroll-page'

describe('gallery scroll pages', () => {
  it('appends one page and stops at the end of the catalog', () => {
    expect(nextGalleryPageCount(0, 25)).toBe(galleryPageSize)
    expect(nextGalleryPageCount(galleryPageSize, 25)).toBe(20)
    expect(nextGalleryPageCount(20, 25)).toBe(25)
    expect(nextGalleryPageCount(25, 25)).toBe(25)
  })
})
