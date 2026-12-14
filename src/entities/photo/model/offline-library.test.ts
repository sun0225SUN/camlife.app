import { describe, expect, it } from 'vitest'
import { filesFromDevPhotoForm, sampleOfflineMetadata } from './offline-library'

describe('offline photo library', () => {
  it('fills attributes only for the local scenery samples', () => {
    expect(sampleOfflineMetadata('Scenery_2025-11-22.jpg')?.city).toBeTruthy()
    expect(sampleOfflineMetadata('folder/Scenery_2025-11-22.jpg')).toEqual(
      sampleOfflineMetadata('Scenery_2025-11-22.jpg'),
    )
    expect(sampleOfflineMetadata('IMG_0001.jpg')).toBeNull()
  })

  it('keeps the folder modification time from the development response', () => {
    const data = new FormData()
    data.append('1700000000000', new File(['jpeg'], 'sample.jpg'), 'sample.jpg')
    const [file] = filesFromDevPhotoForm(data)
    expect(file?.name).toBe('sample.jpg')
    expect(file?.lastModified).toBe(1700000000000)
  })
})
