import { expect, it, vi } from 'vitest'
import { publishPhoto } from './publish-photo'

it('uploads the original and stores the parsed photo record', async () => {
  const file = new File([new Uint8Array([1, 2, 3])], 'Harbor.JPG', {
    type: 'image/jpeg',
  })
  const prepareUpload = vi.fn().mockResolvedValue({
    key: 'photos/photo-1.jpg',
    signedUrl: 'https://upload.example/photo',
    publicUrl: 'https://files.example/photos/photo-1.jpg',
  })
  const create = vi.fn().mockResolvedValue({ id: 'photo-1' })
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 })
  vi.stubGlobal('fetch', fetchMock)

  await publishPhoto(file, {
    photos: {
      prepareUpload: { mutate: prepareUpload },
      create: { mutate: create },
    },
  })

  expect(prepareUpload).toHaveBeenCalledWith({
    fileName: 'Harbor.JPG',
    fileType: 'image/jpeg',
  })
  expect(fetchMock).toHaveBeenCalledWith('https://upload.example/photo', {
    method: 'PUT',
    body: file,
    headers: { 'content-type': 'image/jpeg' },
  })
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({
      key: 'photos/photo-1.jpg',
      url: 'https://files.example/photos/photo-1.jpg',
      fileName: 'Harbor.JPG',
      title: 'Harbor',
      fileSize: 3,
    }),
  )
  vi.unstubAllGlobals()
})
