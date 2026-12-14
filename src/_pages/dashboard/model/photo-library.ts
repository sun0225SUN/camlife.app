import type { AssetItem } from './asset-loader'

export interface LibraryFolder {
  path: string
  name: string
  count: number
}

export type LibraryLocation =
  | { kind: 'folder'; path: string }
  | {
      kind: 'library' | 'collections' | 'favorites' | 'map' | 'recent'
    }

export const libraryRoot = { kind: 'library' } as const
export const albumsRoot = { kind: 'folder', path: '' } as const

export function photosForLocation(
  assets: AssetItem[],
  location: LibraryLocation,
  recursive: boolean,
) {
  switch (location.kind) {
    case 'folder':
      return assets.filter((asset) => {
        const folder = getAssetFolder(asset)
        return recursive
          ? isInFolder(folder, location.path)
          : folder === location.path
      })
    case 'favorites':
      return assets.filter((asset) => asset.flag === 'pick')
    default:
      return assets
  }
}

export function groupPhotosByMonth(assets: AssetItem[]) {
  const groups = new Map<string, AssetItem[]>()
  for (const asset of assets) {
    const taken = asset.exif.dateTaken?.slice(0, 7)
    const month =
      taken && /^\d{4}-(0[1-9]|1[0-2])$/.test(taken)
        ? taken
        : new Date(asset.lastModified || asset.importedAt)
            .toISOString()
            .slice(0, 7)
    const photos = groups.get(month) ?? []
    photos.push(asset)
    groups.set(month, photos)
  }
  return [...groups].sort(([a], [b]) => b.localeCompare(a))
}

export function folderPath(parent: string, name: string) {
  return parent ? `${parent}/${name}` : name
}

export function parentFolder(path: string) {
  return path.slice(0, Math.max(0, path.lastIndexOf('/')))
}

export function getAssetFolder(asset: AssetItem) {
  return asset.libraryFolder ?? parentFolder(asset.relativePath)
}

export function getFolderTrail(path: string) {
  let currentPath = ''
  return path
    .split('/')
    .filter(Boolean)
    .map((name) => {
      currentPath = folderPath(currentPath, name)
      return { name, path: currentPath }
    })
}

export function getFolderIndex(
  assets: readonly AssetItem[],
  paths: readonly string[],
) {
  const children = new Map<string, LibraryFolder[]>()
  const folders = new Map<string, LibraryFolder>()

  function ensureTrail(path: string) {
    return getFolderTrail(path).map(({ name, path }) => {
      const existing = folders.get(path)
      if (existing) return existing
      const folder = { name, path, count: 0 }
      folders.set(path, folder)
      const parent = parentFolder(path)
      const siblings = children.get(parent) ?? []
      siblings.push(folder)
      children.set(parent, siblings)
      return folder
    })
  }

  for (const path of paths) ensureTrail(path)
  for (const asset of assets) {
    for (const folder of ensureTrail(getAssetFolder(asset))) folder.count++
  }
  for (const siblings of children.values()) {
    siblings.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true }),
    )
  }
  return { children, folders }
}

export function isInFolder(path: string, folder: string) {
  return !folder || path === folder || path.startsWith(`${folder}/`)
}

export function sameLibraryLocation(a: LibraryLocation, b: LibraryLocation) {
  return (
    a.kind === b.kind &&
    (a.kind !== 'folder' || (b.kind === 'folder' && a.path === b.path))
  )
}

export function isValidEntryName(name: string) {
  return Boolean(name && name !== '.' && name !== '..' && !/[/\\]/.test(name))
}
