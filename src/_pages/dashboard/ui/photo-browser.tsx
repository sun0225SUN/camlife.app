import { ChevronRight, Folder, Heart, PencilLine, Star } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'
import { cn } from '@/shared/lib/cn'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/shared/ui/context-menu'
import { formatFileSize } from '../model/asset-exif'
import type { AssetItem } from '../model/asset-loader'
import {
  getAssetFolder,
  type LibraryFolder,
  parentFolder,
} from '../model/photo-library'
import { FolderButton } from './folder-button'

const rowClass =
  'flex min-w-0 cursor-pointer items-center gap-2.5 rounded-md text-left text-sm outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring'

const selectedClass = 'bg-accent text-accent-foreground hover:bg-accent'

type FolderProps = {
  folders: LibraryFolder[]
  onOpen: (path: string) => void
  renamablePaths?: ReadonlySet<string>
  onRename?: (path: string) => void
}

export function AlbumFolderTiles({
  folders,
  onOpen,
  renamablePaths,
  onRename,
}: FolderProps) {
  const t = useTranslations('dashboard.assets')
  return (
    <>
      {folders.map((folder) => {
        const tile = (
          <FolderButton
            path={folder.path}
            onOpen={onOpen}
            className='group focus-visible:ring-ring flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-lg px-1.5 py-3 text-center outline-none focus-visible:ring-2'
            title={folder.name}
          >
            <span
              aria-hidden='true'
              className='group-hover:bg-accent/75 grid size-(--photo-icon-size) max-w-full place-items-center rounded-lg'
            >
              <span className='relative block h-[72%] w-[84%]'>
                <span className='absolute inset-x-0 top-[13%] bottom-0 rounded-md bg-linear-to-b from-[#63c4ee] to-[#278bc2]' />
                <span className='absolute top-0 left-0 h-[30%] w-[44%] rounded-t-md bg-linear-to-b from-[#63c4ee] to-[#278bc2]' />
                <span className='absolute inset-x-0 top-[18%] bottom-0 rounded-md border-t-[2.5px] border-white bg-linear-to-b from-[#71cef5] to-[#46afe0] shadow-sm' />
              </span>
            </span>
            <span className='group-hover:bg-accent max-w-full truncate rounded-md px-1.5 py-0.5 text-sm font-medium'>
              {folder.name}
            </span>
            <span className='sr-only'>
              {t('photo-count', { count: folder.count })}
            </span>
          </FolderButton>
        )

        if (!onRename || !renamablePaths?.has(folder.path)) {
          return <div key={folder.path}>{tile}</div>
        }

        return (
          <ContextMenu key={folder.path}>
            <ContextMenuTrigger render={tile} />
            <ContextMenuContent>
              <ContextMenuItem onClick={() => onRename(folder.path)}>
                <PencilLine />
                {t('edit.rename-category')}
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        )
      })}
    </>
  )
}

type FileProps = {
  assets: AssetItem[]
  selectedId: string | null
  onSelect: (id: string) => void
}

function FileName({ asset }: { asset: AssetItem }) {
  return (
    <>
      {/* biome-ignore lint/performance/noImgElement: local browser object URL */}
      <img
        alt=''
        className='bg-muted size-7 shrink-0 rounded object-cover'
        loading='lazy'
        src={asset.thumbUrl}
      />
      <span className='min-w-0 flex-1 truncate'>{asset.name}</span>
      {asset.rating > 0 ? (
        <Star
          aria-hidden='true'
          className='text-muted-foreground size-3 shrink-0'
        />
      ) : null}
      {asset.flag === 'pick' ? (
        <Heart
          aria-hidden='true'
          className='text-muted-foreground size-3 shrink-0'
        />
      ) : null}
    </>
  )
}

export function PhotoList({
  folders,
  onOpen,
  assets,
  selectedId,
  onSelect,
  showPath,
}: FolderProps & FileProps & { showPath: boolean }) {
  const t = useTranslations('dashboard.assets')
  const columns =
    'grid grid-cols-[minmax(0,1fr)_4.5rem] gap-3 sm:grid-cols-[minmax(0,1fr)_5rem_5rem]'

  return (
    <div className='border-border/80 overflow-hidden rounded-lg border'>
      <div
        aria-hidden='true'
        className={cn(
          columns,
          'bg-muted/50 text-muted-foreground border-border border-b px-3 py-2 text-xs',
        )}
      >
        <span>{t('sort.name')}</span>
        <span className='hidden sm:block'>{t('file-type')}</span>
        <span className='text-right'>{t('sort.size')}</span>
      </div>
      <ul className='divide-border/60 divide-y p-1'>
        {folders.map((folder) => (
          <li key={folder.path} className='py-0.5'>
            <FolderButton
              path={folder.path}
              onOpen={onOpen}
              className={cn(rowClass, columns, 'w-full px-2 py-1.5')}
            >
              <span className='flex min-w-0 items-center gap-2.5'>
                <Folder
                  aria-hidden='true'
                  className='bg-muted text-foreground size-7 shrink-0 rounded p-1.5'
                />
                <span className='min-w-0'>
                  <span className='block truncate' title={folder.name}>
                    {folder.name}
                  </span>
                  {showPath && parentFolder(folder.path) ? (
                    <span className='text-muted-foreground block truncate text-xs'>
                      {parentFolder(folder.path)}
                    </span>
                  ) : null}
                </span>
              </span>
              <span className='text-muted-foreground hidden text-xs sm:block'>
                {t('folder')}
              </span>
              <ChevronRight
                aria-hidden='true'
                className='text-muted-foreground ml-auto size-4'
              />
            </FolderButton>
          </li>
        ))}
        {assets.map((asset) => (
          <li key={asset.id} className='py-0.5'>
            <button
              aria-pressed={asset.id === selectedId}
              className={cn(
                rowClass,
                columns,
                'w-full px-2 py-1.5',
                asset.id === selectedId && selectedClass,
              )}
              data-asset-id={asset.id}
              title={asset.name}
              onClick={() => onSelect(asset.id)}
              type='button'
            >
              <span className='min-w-0'>
                <span className='flex min-w-0 items-center gap-2.5'>
                  <FileName asset={asset} />
                </span>
                {showPath && getAssetFolder(asset) ? (
                  <span className='text-muted-foreground mt-0.5 block truncate pl-9 text-xs'>
                    {getAssetFolder(asset)}
                  </span>
                ) : null}
              </span>
              <span className='text-muted-foreground hidden truncate text-xs sm:block'>
                {asset.fileType}
              </span>
              <span className='text-muted-foreground text-right text-xs tabular-nums'>
                {formatFileSize(asset.size)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function PhotoColumns({
  columns,
  onOpen,
  assets,
  selectedId,
  onSelect,
}: FileProps & {
  columns: {
    path: string
    name: string
    folders: LibraryFolder[]
    activeChild?: string
  }[]
  onOpen: (path: string) => void
}) {
  const t = useTranslations('dashboard.assets')
  const ref = useRef<HTMLDivElement>(null)
  const currentPath = columns.at(-1)?.path

  useEffect(() => {
    const container = ref.current
    if (container && currentPath !== undefined) {
      container.scrollLeft = container.scrollWidth
    }
  }, [currentPath])

  return (
    <div
      className='border-border/80 flex h-full min-h-44 flex-1 overflow-x-auto rounded-lg border'
      ref={ref}
    >
      {columns.map((column, index) => (
        <section
          aria-label={column.name}
          className='border-border/80 flex w-48 shrink-0 flex-col border-r last:w-auto last:min-w-48 last:flex-1 last:border-r-0'
          key={column.path}
        >
          <h3 className='text-muted-foreground bg-muted/40 border-border shrink-0 truncate border-b px-3 py-2 text-xs font-medium'>
            {column.name}
          </h3>
          <div className='min-h-0 flex-1 overflow-y-auto p-1.5'>
            {column.folders.map((folder) => (
              <FolderButton
                path={folder.path}
                onOpen={onOpen}
                aria-current={
                  column.activeChild === folder.path ? 'location' : undefined
                }
                className={cn(
                  rowClass,
                  'w-full px-2 py-2',
                  column.activeChild === folder.path && selectedClass,
                )}
                key={folder.path}
              >
                <Folder
                  aria-hidden='true'
                  className='text-muted-foreground size-4 shrink-0'
                />
                <span className='min-w-0 flex-1 truncate' title={folder.name}>
                  {folder.name}
                </span>
                <ChevronRight
                  aria-hidden='true'
                  className='text-muted-foreground size-3.5 shrink-0'
                />
              </FolderButton>
            ))}
            {index === columns.length - 1 &&
              assets.map((asset) => (
                <button
                  aria-pressed={asset.id === selectedId}
                  className={cn(
                    rowClass,
                    'w-full px-2 py-1',
                    asset.id === selectedId && selectedClass,
                  )}
                  key={asset.id}
                  data-asset-id={asset.id}
                  title={asset.name}
                  onClick={() => onSelect(asset.id)}
                  type='button'
                >
                  <FileName asset={asset} />
                </button>
              ))}
            {index === columns.length - 1 &&
            column.folders.length === 0 &&
            assets.length === 0 ? (
              <p className='text-muted-foreground px-2 py-3 text-xs'>
                {t('empty-location')}
              </p>
            ) : null}
          </div>
        </section>
      ))}
    </div>
  )
}
