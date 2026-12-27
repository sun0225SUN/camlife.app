import { readUploadedPhoto } from '@/entities/photo'
import { uploadFileToSignedUrl } from '@/shared/storage/upload'

interface PhotoUploadClient {
  photos: {
    prepareUpload: {
      mutate: (input: { fileName: string; fileType: string }) => Promise<{
        key: string
        signedUrl: string
        publicUrl: string
      }>
    }
    create: {
      mutate: (input: {
        key: string
        url: string
        fileName: string
        fileSize: number
        title: string
        width?: number
        height?: number
        aspectRatio?: number
        make?: string
        model?: string
        lensModel?: string
        focalLength?: number
        focalLength35mm?: number
        fNumber?: number
        iso?: number
        exposureTime?: number
        latitude?: number
        longitude?: number
        gpsAltitude?: number
        dateTimeOriginal?: Date
        categoryId?: string
      }) => Promise<{ id: string; categoryId: string | null }>
    }
  }
}

export async function publishPhoto(
  file: File,
  client: PhotoUploadClient,
  categoryId?: string,
) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only images can be uploaded')
  }
  const prepared = await client.photos.prepareUpload.mutate({
    fileName: file.name,
    fileType: file.type,
  })
  await uploadFileToSignedUrl(file, prepared.signedUrl)
  const parsed = await readUploadedPhoto(file)
  const photo = await client.photos.create.mutate({
    key: prepared.key,
    url: prepared.publicUrl,
    fileName: file.name,
    fileSize: file.size,
    categoryId,
    ...parsed,
  })
  return photo
}
