import type { AssetItem } from './asset-loader'
import { getAssetDate } from './photo-library'

export function getActivityYear(
  assets: readonly AssetItem[],
  currentYear: number,
) {
  if (
    assets.some((asset) => getAssetDate(asset).getUTCFullYear() === currentYear)
  ) {
    return currentYear
  }
  const newestPhotoYear = assets.reduce(
    (latestYear, asset) =>
      Math.max(latestYear, getAssetDate(asset).getUTCFullYear()),
    Number.NEGATIVE_INFINITY,
  )
  return Number.isFinite(newestPhotoYear) ? newestPhotoYear : currentYear
}

export function getActivityYears(
  assets: readonly AssetItem[],
  currentYear: number,
) {
  const years = new Set<number>([currentYear])
  for (const asset of assets) {
    const date = getAssetDate(asset)
    if (!Number.isNaN(date.getTime())) years.add(date.getUTCFullYear())
  }
  return [...years].sort((left, right) => right - left)
}

export function groupPhotosByActivityDate(assets: readonly AssetItem[]) {
  const grouped = new Map<string, AssetItem[]>()
  for (const asset of assets) {
    const date = getAssetDate(asset)
    if (Number.isNaN(date.getTime())) continue
    const key = date.toISOString().slice(0, 10)
    const photos = grouped.get(key)
    if (photos) photos.push(asset)
    else grouped.set(key, [asset])
  }
  return grouped
}

export function getPhotoContributions(
  assets: readonly AssetItem[],
  year?: number,
) {
  const counts = new Map<string, number>()
  for (const asset of assets) {
    const date = getAssetDate(asset)
    if (Number.isNaN(date.getTime())) continue
    if (year !== undefined && date.getUTCFullYear() !== year) continue
    const key = date.toISOString().slice(0, 10)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts].map(([date, count]) => ({ date, count }))
}
