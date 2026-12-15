import { Folder } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'
import { cn } from '@/shared/lib/cn'
import type { AssetItem } from '../model/asset-loader'
import type { LibraryFolder } from '../model/photo-library'

const stripItemClass =
  'hover:bg-accent focus-visible:ring-ring flex w-20 shrink-0 cursor-pointer flex-col items-center gap-1 rounded-lg p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-inset'

export function PhotoFilmstrip({
  folders,
  assets,
  selectedId,
  onOpen,
  onSelect,
  onPreview,
}: {
  folders: LibraryFolder[]
  assets: AssetItem[]
  selectedId: string | null
  onOpen: (path: string) => void
  onSelect: (id: string) => void
  onPreview: (asset: AssetItem) => void
}) {
  const t = useTranslations('dashboard.assets')
  const stripRef = useRef<HTMLElement>(null)
  const activeRef = useRef<HTMLButtonElement>(null)
  const selectedIndex = assets.findIndex((asset) => asset.id === selectedId)
  const displayed = assets[selectedIndex] ?? assets[0]

  useEffect(() => {
    if (selectedIndex < 0) return
    const strip = stripRef.current
    const active = activeRef.current
    if (!strip || !active) return
    const viewport = strip.getBoundingClientRect()
    const item = active.getBoundingClientRect()
    if (item.left < viewport.left) strip.scrollLeft += item.left - viewport.left
    if (item.right > viewport.right)
      strip.scrollLeft += item.right - viewport.right
  }, [selectedIndex])

  return (
    <div className='grid h-full min-h-72 grid-rows-[minmax(0,1fr)_auto] gap-3'>
      {displayed ? (
        <figure className='flex min-h-0 flex-col rounded-lg'>
          <div className='relative min-h-0 flex-1'>
            {/* biome-ignore lint/performance/noImgElement: local browser object URL */}
            <img
              alt={displayed.name}
              className='absolute inset-0 m-auto max-h-full max-w-full rounded-md object-contain'
              src={displayed.url}
            />
          </div>
          <figcaption className='truncate px-3 pt-2 text-center text-sm font-medium'>
            {displayed.name}
          </figcaption>
        </figure>
      ) : (
        <div className='text-muted-foreground flex items-center justify-center gap-2 text-sm'>
          <Folder aria-hidden='true' className='size-4' />
          {t('gallery-open-folder')}
        </div>
      )}
      <nav
        aria-label={t('gallery-thumbnails')}
        className='border-border bg-muted/30 flex min-w-0 gap-1 overflow-x-auto rounded-xl border p-1.5'
        ref={stripRef}
      >
        {folders.map((folder) => (
          <button
            className={stripItemClass}
            key={folder.path}
            onClick={() => onOpen(folder.path)}
            title={folder.name}
            type='button'
          >
            <span className='bg-muted flex h-12 w-full items-center justify-center rounded-md'>
              <Folder
                aria-hidden='true'
                className='size-6 fill-sky-300 text-sky-600'
              />
            </span>
            <span className='w-full truncate text-xs'>{folder.name}</span>
          </button>
        ))}
        {assets.map((asset) => {
          const selected = asset.id === selectedId
          return (
            <button
              aria-pressed={selected}
              className={cn(
                stripItemClass,
                selected &&
                  'bg-accent text-accent-foreground ring-ring ring-1 ring-inset',
              )}
              data-asset-id={asset.id}
              key={asset.id}
              onClick={() => onSelect(asset.id)}
              onDoubleClick={() => onPreview(asset)}
              ref={selected ? activeRef : undefined}
              title={asset.name}
              type='button'
            >
              {/* biome-ignore lint/performance/noImgElement: local browser object URL */}
              <img
                alt=''
                className='bg-muted h-12 w-full rounded-md object-contain'
                loading='lazy'
                src={asset.thumbUrl}
              />
              <span className='w-full truncate text-xs'>{asset.name}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
