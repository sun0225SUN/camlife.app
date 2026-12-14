import { afterEach, expect, it, vi } from 'vitest'
import { loadLocalAssets } from './asset-loader'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('excludes Finder metadata and non-images from the photo count', async () => {
  const files = ['.DS_Store', '._One.jpg', 'notes.txt'].map(
    (name) => new File(['data'], name),
  )
  const progress = vi.fn()
  expect(await loadLocalAssets(files, undefined, progress)).toEqual({
    imported: 0,
    failed: [],
  })
  expect(progress).not.toHaveBeenCalled()
})

it('publishes each photo as it finishes and counts only failed images', async () => {
  const images: HTMLImageElement[] = []
  vi.stubGlobal('Image', function createImage() {
    const image = document.createElement('img')
    images.push(image)
    return image
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn(() => 'blob:test'),
    revokeObjectURL: vi.fn(),
  })
  const files = ['One.jpg', '.DS_Store', 'Two.jpg'].map(
    (name) => new File(['data'], name),
  )
  const progress = vi.fn()
  const result = loadLocalAssets(files, undefined, progress)
  expect(progress).toHaveBeenCalledWith(0, 2)
  images[1].onload?.(new Event('load'))
  await vi.waitFor(() =>
    expect(progress).toHaveBeenCalledWith(
      1,
      2,
      expect.objectContaining({ name: 'Two.jpg' }),
    ),
  )
  images[0].onerror?.(new Event('error'))
  expect(await result).toEqual({ imported: 1, failed: ['One.jpg'] })
  expect(progress).toHaveBeenLastCalledWith(2, 2, undefined)
  expect(URL.revokeObjectURL).toHaveBeenCalledOnce()
})
