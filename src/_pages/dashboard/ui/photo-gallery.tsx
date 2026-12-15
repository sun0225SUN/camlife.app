import { Heart, Star } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { formatDimensions, formatFileSize } from '../model/asset-exif'
import type { AssetItem } from '../model/asset-loader'
import type { AssetLayoutMode } from '../model/assets-store'

const TILE_COLUMNS: Record<number, string> = {
  1: 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4',
  2: 'grid-cols-3 sm:grid-cols-4 xl:grid-cols-5',
  3: 'grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7',
  4: 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8',
  5: 'grid-cols-5 sm:grid-cols-7 lg:grid-cols-8 xl:grid-cols-10',
}

const WATERFALL_COLUMNS: Record<number, string> = {
  1: 'columns-1 sm:columns-2 xl:columns-3',
  2: 'columns-2 sm:columns-3 xl:columns-4',
  3: 'columns-2 sm:columns-3 lg:columns-4 xl:columns-5',
  4: 'columns-2 sm:columns-4 lg:columns-5 xl:columns-6',
  5: 'columns-3 sm:columns-5 lg:columns-6 xl:columns-7',
}

const WATERFALL_COLUMNS_WITH_INSPECTOR: Record<number, string> = {
  1: 'columns-1 sm:columns-2',
  2: 'columns-2 sm:columns-3',
  3: 'columns-2 sm:columns-3 xl:columns-4',
  4: 'columns-2 sm:columns-3 xl:columns-5',
  5: 'columns-3 sm:columns-4 xl:columns-6',
}

const JUSTIFIED_ROW_HEIGHT: Record<number, number> = {
  1: 290,
  2: 245,
  3: 205,
  4: 170,
  5: 140,
}

function AssetOverlayBadges({ item }: { item: AssetItem }) {
  if (item.flag === 'none' && item.rating === 0) return null
  return (
    <div className='bg-background/80 absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] backdrop-blur-sm'>
      {item.flag === 'pick' ? (
        <Heart className='text-foreground size-2.5 fill-current' />
      ) : null}
      {item.rating > 0 ? (
        <span className='flex items-center gap-0.5 font-medium tabular-nums'>
          <Star className='size-2.5 fill-current' />
          {item.rating}
        </span>
      ) : null}
    </div>
  )
}

export function PhotoGallery({
  items: visibleAssets,
  layout,
  zoom,
  selectedId,
  showInspector,
  onSelect,
  onPreview,
}: {
  items: AssetItem[]
  layout: Exclude<AssetLayoutMode, 'list' | 'columns' | 'filmstrip'>
  zoom: number
  selectedId: string | null
  showInspector: boolean
  onSelect: (id: string) => void
  onPreview: (asset: AssetItem) => void
}) {
  const justifiedHeight = JUSTIFIED_ROW_HEIGHT[zoom] ?? 205
  return layout === 'tiles' ? (
    <div className={cn('grid gap-1.5', TILE_COLUMNS[zoom])}>
      {visibleAssets.map((item) => {
        const isSelected = item.id === selectedId
        return (
          <button
            className={cn(
              'group bg-muted/50 focus-visible:outline-ring relative aspect-square w-full cursor-pointer overflow-hidden rounded-lg text-left transition-colors',
              isSelected
                ? 'ring-primary ring-2'
                : 'ring-border/40 hover:ring-foreground/40 ring-1',
            )}
            key={item.id}
            aria-pressed={isSelected}
            data-asset-id={item.id}
            onClick={() => onSelect(item.id)}
            onDoubleClick={() => onPreview(item)}
            title={item.name}
            type='button'
          >
            {/* biome-ignore lint/performance/noImgElement: in-memory object URL thumbnail */}
            <img
              alt=''
              className={cn(
                'size-full object-cover',
                item.flag === 'reject' && 'opacity-45 grayscale',
              )}
              decoding='async'
              loading='lazy'
              src={item.thumbUrl}
            />
            <AssetOverlayBadges item={item} />
          </button>
        )
      })}
    </div>
  ) : layout === 'justified' ? (
    <div className='flex flex-wrap gap-2'>
      {visibleAssets.map((item) => {
        const isSelected = item.id === selectedId
        const ratio =
          item.width > 0 && item.height > 0 ? item.width / item.height : 4 / 3
        const basisWidth = Math.round(justifiedHeight * ratio)
        return (
          <button
            className={cn(
              'group bg-muted/50 focus-visible:outline-ring relative cursor-pointer overflow-hidden rounded-lg text-left transition-colors',
              isSelected
                ? 'ring-primary ring-2'
                : 'ring-border/40 hover:ring-foreground/40 ring-1',
            )}
            key={item.id}
            aria-pressed={isSelected}
            data-asset-id={item.id}
            onClick={() => onSelect(item.id)}
            onDoubleClick={() => onPreview(item)}
            style={{
              height: justifiedHeight,
              flexGrow: ratio,
              flexBasis: `${basisWidth}px`,
            }}
            title={item.name}
            type='button'
          >
            {/* biome-ignore lint/performance/noImgElement: in-memory object URL thumbnail */}
            <img
              alt=''
              className={cn(
                'size-full object-cover',
                item.flag === 'reject' && 'opacity-45 grayscale',
              )}
              decoding='async'
              loading='lazy'
              src={item.thumbUrl}
            />
            <AssetOverlayBadges item={item} />
          </button>
        )
      })}
      <div aria-hidden='true' className='grow-10' />
    </div>
  ) : layout === 'waterfall' ? (
    <div
      className={cn(
        'gap-3',
        showInspector
          ? WATERFALL_COLUMNS_WITH_INSPECTOR[zoom]
          : WATERFALL_COLUMNS[zoom],
      )}
    >
      {visibleAssets.map((item) => {
        const isSelected = item.id === selectedId
        return (
          <button
            className='group focus-visible:outline-ring mb-3 flex w-full cursor-pointer break-inside-avoid flex-col gap-1.5 text-left'
            key={item.id}
            aria-pressed={isSelected}
            data-asset-id={item.id}
            onClick={() => onSelect(item.id)}
            onDoubleClick={() => onPreview(item)}
            type='button'
          >
            <div
              className={cn(
                'bg-muted/50 relative w-full overflow-hidden rounded-lg transition-all',
                isSelected
                  ? 'ring-primary ring-2'
                  : 'ring-border/50 group-hover:ring-foreground/40 ring-1',
              )}
            >
              {/* biome-ignore lint/performance/noImgElement: in-memory object URL thumbnail */}
              <img
                alt=''
                className={cn(
                  'block h-auto w-full',
                  item.flag === 'reject' && 'opacity-45 grayscale',
                )}
                decoding='async'
                loading='lazy'
                src={item.thumbUrl}
              />
              <AssetOverlayBadges item={item} />
            </div>
            <div className='flex flex-col px-0.5'>
              <span className='truncate text-xs font-medium'>{item.name}</span>
              <span className='text-muted-foreground truncate text-[11px] tabular-nums'>
                {formatDimensions(item.width, item.height)} ·{' '}
                {formatFileSize(item.size)}
              </span>
            </div>
          </button>
        )
      })}
    </div>
  ) : (
    visibleAssets.map((item) => {
      const isSelected = item.id === selectedId
      return (
        <button
          aria-pressed={isSelected}
          className='group focus-visible:ring-ring flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-lg px-1.5 py-3 text-center outline-none focus-visible:ring-2'
          data-asset-id={item.id}
          key={item.id}
          onClick={() => onSelect(item.id)}
          onDoubleClick={() => onPreview(item)}
          title={item.name}
          type='button'
        >
          <div
            className={cn(
              'group-hover:bg-accent/75 grid size-(--photo-icon-size) max-w-full place-items-center rounded-lg p-1.5',
              isSelected && 'bg-accent ring-border ring-1',
            )}
          >
            <div className='relative grid size-full place-items-center'>
              {/* biome-ignore lint/performance/noImgElement: in-memory object URL thumbnail */}
              <img
                alt=''
                className={cn(
                  'max-h-full max-w-full rounded-sm object-contain shadow-sm',
                  item.flag === 'reject' && 'opacity-45 grayscale',
                )}
                decoding='async'
                loading='lazy'
                src={item.thumbUrl}
              />
              <AssetOverlayBadges item={item} />
            </div>
          </div>
          <span
            className={cn(
              'group-hover:bg-accent max-w-full truncate rounded-md px-1.5 py-0.5 text-sm font-medium',
              isSelected && 'bg-accent text-accent-foreground',
            )}
          >
            {item.name}
          </span>
        </button>
      )
    })
  )
}
