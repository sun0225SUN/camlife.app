import { type DevPhotoMetadata, devPhotoMetadata } from './dev-metadata'

/**
 * Temporary development library. `.dev-photos` stands in for an uploaded
 * folder so the public gallery and the dashboard can be exercised before
 * online storage exists. Delete this module with that path.
 */
const sampleOfflineName = /^Scenery_\d{4}-\d{2}-\d{2}\./i

export function sampleOfflineMetadata(
  fileName: string,
): DevPhotoMetadata | null {
  const base = fileName.split(/[/\\]/).pop() ?? fileName
  if (!sampleOfflineName.test(base)) return null
  return devPhotoMetadata(base)
}

export function filesFromDevPhotoForm(data: FormData) {
  const files: File[] = []
  for (const [modified, value] of data) {
    if (typeof value === 'string') continue
    const lastModified = Number(modified)
    files.push(
      new File([value], value.name, {
        lastModified: Number.isFinite(lastModified)
          ? lastModified
          : value.lastModified,
        type: value.type,
      }),
    )
  }
  return files
}
