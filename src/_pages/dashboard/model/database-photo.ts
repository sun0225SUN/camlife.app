import type { photos } from '@/shared/db/schema/photos'
import { formatCamera, formatDateTime, formatFocalLength } from './asset-exif'
import type { AssetItem } from './asset-loader'

export type DatabasePhotoRecord = Pick<
  typeof photos.$inferSelect,
  | 'id'
  | 'categoryId'
  | 'url'
  | 'fileName'
  | 'fileSize'
  | 'title'
  | 'description'
  | 'rating'
  | 'isFavorite'
  | 'width'
  | 'height'
  | 'compressedUrl'
  | 'make'
  | 'model'
  | 'lensModel'
  | 'focalLength'
  | 'fNumber'
  | 'iso'
  | 'exposureTime'
  | 'latitude'
  | 'longitude'
  | 'dateTimeOriginal'
  | 'createdAt'
  | 'updatedAt'
> & { categoryName: string | null }

export function databasePhotoToAsset(photo: DatabasePhotoRecord): AssetItem {
  const categoryName = photo.categoryName
  const dateTaken = photo.dateTimeOriginal
    ? formatDateTime(photo.dateTimeOriginal.toISOString())
    : undefined

  return {
    id: photo.id,
    name: photo.fileName,
    url: photo.url,
    thumbUrl: photo.compressedUrl ?? photo.url,
    size: photo.fileSize,
    fileType: fileType(photo.fileName),
    width: photo.width ?? 0,
    height: photo.height ?? 0,
    palette: [],
    folder: categoryName ?? undefined,
    relativePath: categoryName
      ? `${categoryName}/${photo.fileName}`
      : photo.fileName,
    libraryFolder: categoryName ?? undefined,
    databaseCategoryId: photo.categoryId,
    lastModified: photo.updatedAt.getTime(),
    importedAt: photo.createdAt.getTime(),
    rating: photo.rating,
    flag: photo.isFavorite ? 'pick' : 'none',
    title: photo.title,
    description: photo.description,
    tags: [],
    exif: {
      camera: formatCamera(photo.make ?? undefined, photo.model ?? undefined),
      lens: photo.lensModel ?? undefined,
      focalLength: photo.focalLength
        ? formatFocalLength(String(photo.focalLength))
        : undefined,
      aperture: photo.fNumber ? `f/${photo.fNumber}` : undefined,
      shutter: photo.exposureTime ? `${photo.exposureTime}s` : undefined,
      iso: photo.iso ? `ISO ${photo.iso}` : undefined,
      dateTaken,
      latitude: photo.latitude ?? undefined,
      longitude: photo.longitude ?? undefined,
    },
  }
}

function fileType(name: string) {
  const extension = name.split('.').pop()?.toUpperCase()
  if (!extension || extension === name.toUpperCase()) return 'IMG'
  return extension === 'JPEG' ? 'JPG' : extension
}
