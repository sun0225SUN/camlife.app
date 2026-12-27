import type { CSSProperties } from 'react'
import type { AssetItem } from '../model/asset-loader'
import './photo-folder.css'

const FOLDER_WIDTH = 143
const FOLDER_HEIGHT = 93
const FOLDER_TAB_HEIGHT = 7.55
const FOLDER_TAB_WIDTH = 47
const FOLDER_STROKE_WIDTH = 1
const FOLDER_INSET = 4
const FOLDER_RADIUS = 5
const COVER_PHOTOS = 3
const PEEK_PHOTOS = 4

const PEEK_DIRECTIONS = [
  { x: -28, y: -40, r: -14 },
  { x: -16, y: -48, r: -4 },
  { x: 0, y: -52, r: 0 },
  { x: 16, y: -48, r: 6 },
  { x: 28, y: -40, r: 14 },
] as const

function folderPath() {
  const inset = FOLDER_STROKE_WIDTH / 2
  const radius = FOLDER_RADIUS + FOLDER_INSET
  const left = inset
  const top = inset
  const right = FOLDER_WIDTH - inset
  const bottom = FOLDER_HEIGHT - inset
  const tabY = FOLDER_TAB_HEIGHT
  const s45 = Math.SQRT1_2
  const chamfer = tabY - top + 2 * radius * (Math.SQRT2 - 1)
  const tabRight = FOLDER_TAB_WIDTH
  const tabTopEnd = tabRight - chamfer
  const arc = (sweep: 0 | 1, x: number, y: number) =>
    `A${radius} ${radius} 0 0 ${sweep} ${x} ${y}`
  return [
    `M${left + radius} ${top}`,
    `H${tabTopEnd}`,
    arc(1, tabTopEnd + radius * s45, top + radius * (1 - s45)),
    `L${tabRight - radius * s45} ${tabY - radius * (1 - s45)}`,
    arc(0, tabRight, tabY),
    `H${right - radius}`,
    arc(1, right, tabY + radius),
    `V${bottom - radius}`,
    arc(1, right - radius, bottom),
    `H${left + radius}`,
    arc(1, left, bottom - radius),
    `V${top + radius}`,
    arc(1, left + radius, top),
    'Z',
  ].join('')
}

const FOLDER_PATH = folderPath()

function peekSlots(count: number) {
  const length = PEEK_DIRECTIONS.length
  const total = Math.min(count, length)
  if (total <= 0) return []
  if (total % 2 === 1) {
    const start = Math.floor((length - total) / 2)
    return PEEK_DIRECTIONS.slice(start, start + total)
  }
  const center = Math.floor(length / 2)
  const withoutCenter = [
    ...PEEK_DIRECTIONS.slice(0, center),
    ...PEEK_DIRECTIONS.slice(center + 1),
  ]
  const start = Math.floor((withoutCenter.length - total) / 2)
  return withoutCenter.slice(start, start + total)
}

function hashUnit(value: string, salt: number) {
  let hash = salt
  for (let index = 0; index < value.length; index++) {
    hash = (Math.imul(31, hash) + value.charCodeAt(index)) | 0
  }
  return (hash >>> 0) / 0xffffffff
}

function FolderPhoto({
  photo,
  className,
}: {
  photo: AssetItem
  className?: string
}) {
  return (
    // Library thumbs can be blob URLs from a local import.
    // biome-ignore lint/performance/noImgElement: folder tiles use local or remote thumbs
    <img
      alt=''
      className={className}
      decoding='async'
      loading='lazy'
      src={photo.thumbUrl}
    />
  )
}

export function PhotoFolder({ photos }: { photos: readonly AssetItem[] }) {
  const coverCount = Math.min(photos.length, COVER_PHOTOS)
  const cover = photos.slice(0, coverCount)
  const peeking = [...photos.slice(coverCount), ...cover].slice(0, PEEK_PHOTOS)
  const slots = peekSlots(peeking.length)
  const gridClass =
    coverCount >= 3
      ? 'grid-cols-2 grid-rows-2'
      : coverCount === 2
        ? 'grid-cols-2'
        : 'grid-cols-1'

  return (
    <div
      className='photo-folder relative w-full'
      style={{ aspectRatio: `${FOLDER_WIDTH} / ${FOLDER_HEIGHT}` }}
    >
      <svg
        aria-hidden='true'
        className='absolute inset-0 size-full translate-z-0 drop-shadow-[0px_2px_1px_rgba(0,0,0,0.1)] group-active:brightness-75'
        fill='none'
        viewBox={`0 0 ${FOLDER_WIDTH} ${FOLDER_HEIGHT}`}
      >
        <path
          className='fill-neutral-100 stroke-neutral-300 dark:fill-neutral-800 dark:stroke-neutral-700'
          d={FOLDER_PATH}
          strokeWidth={FOLDER_STROKE_WIDTH}
        />
      </svg>
      {peeking.map((photo, index) => {
        const slot = slots[index] ?? PEEK_DIRECTIONS[2]
        return (
          <div
            className='photo-folder-peek pointer-events-none absolute top-[54%] left-1/2 z-1 aspect-square bg-white shadow-[0_1px_3px_rgba(0,0,0,0.18)] transition-transform duration-200 ease-out group-active:brightness-75'
            key={photo.id}
            style={
              {
                width: '36%',
                padding: 2,
                borderRadius: 6,
                transitionDelay: `${index * 35}ms`,
                '--slot-x': slot.x + (hashUnit(photo.id, 1) - 0.5) * 8,
                '--slot-y': slot.y + (hashUnit(photo.id, 2) - 0.5) * 10,
                '--peek-rotate': `${slot.r + (hashUnit(photo.id, 3) - 0.5) * 14}deg`,
              } as CSSProperties
            }
          >
            <div className='relative size-full overflow-hidden rounded-lg'>
              <FolderPhoto
                className='absolute inset-0 size-full object-cover'
                photo={photo}
              />
            </div>
          </div>
        )
      })}
      <div
        className='absolute z-2 origin-bottom translate-z-2 bg-neutral-100 outline outline-neutral-300 transition-transform duration-300 ease-out group-hover:rotate-x-[-34deg] group-active:brightness-75 after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-linear-to-b after:from-black/50 after:to-black/10 after:opacity-0 after:transition-opacity after:duration-300 after:content-[""] group-hover:after:opacity-100 dark:bg-neutral-800 dark:outline-neutral-700'
        style={{
          top: `${(FOLDER_TAB_HEIGHT / FOLDER_HEIGHT) * 100}%`,
          left: `${(FOLDER_STROKE_WIDTH / 2 / FOLDER_WIDTH) * 100}%`,
          right: `${(FOLDER_STROKE_WIDTH / 2 / FOLDER_WIDTH) * 100}%`,
          bottom: `${(FOLDER_STROKE_WIDTH / 2 / FOLDER_HEIGHT) * 100}%`,
          borderRadius: 8,
          outlineWidth: 1,
          outlineOffset: -0.5,
        }}
      >
        {cover.length > 0 ? (
          <div
            className={`absolute grid gap-px overflow-hidden ${gridClass}`}
            style={{
              inset: '5%',
              borderRadius: 5,
            }}
          >
            {cover.map((photo, index) => (
              <div
                className={
                  coverCount === 3 && index === 0
                    ? 'relative row-span-2 min-h-0 overflow-hidden'
                    : 'relative min-h-0 overflow-hidden'
                }
                key={photo.id}
              >
                <FolderPhoto
                  className='absolute inset-0 size-full object-cover'
                  photo={photo}
                />
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
