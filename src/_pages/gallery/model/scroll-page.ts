/** Same default as main's `perPagePhotosCountInfinite`. */
export const galleryPageSize = 10

export function nextGalleryPageCount(visible: number, total: number) {
  if (visible >= total) return total
  return Math.min(total, visible + galleryPageSize)
}
