'use client'

import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { fullSource } from '../model/display'
import {
  type DragStart,
  indexFromSwipe,
  neighborIndex,
  type Pan,
  panFromDrag,
  REST_VIEW,
  viewFromDoubleClick,
  zoomFromWheel,
} from '../model/session'
import type { ImageLightboxSlide } from '../types'

function SlideImage({
  alt,
  src,
  fullSrc,
  fullReady,
  style,
}: {
  alt: string
  src: string
  fullSrc?: string
  fullReady: boolean
  style: CSSProperties
}) {
  return (
    <div className='relative' style={style}>
      {/* Plain img: this package is not a Next.js module, and slides may be object URLs. */}
      {/* biome-ignore lint/performance/noImgElement: framework-agnostic package */}
      <img
        alt={fullReady ? '' : alt}
        aria-hidden={fullReady || undefined}
        className='max-h-[70vh] max-w-full object-contain select-none'
        draggable={false}
        src={src}
      />
      {fullReady && fullSrc ? (
        // biome-ignore lint/performance/noImgElement: framework-agnostic package
        <img
          alt={alt}
          className='absolute inset-0 h-full w-full object-contain select-none'
          draggable={false}
          src={fullSrc}
        />
      ) : null}
    </div>
  )
}

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

const controlClass =
  'absolute z-50 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 hover:scale-110 active:scale-95 border-black/20 bg-white/30 text-black hover:bg-white/50 dark:border-white/20 dark:bg-black/30 dark:text-white dark:hover:bg-black/50'

export function ImageLightbox({
  slides,
  index,
  onIndexChange,
  onClose,
  footer,
}: {
  slides: readonly ImageLightboxSlide[]
  index: number
  onIndexChange: (index: number) => void
  onClose: () => void
  footer?: ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const drag = useRef<(DragStart & { id: number }) | null>(null)
  const slide = slides[index]
  const [zoom, setZoom] = useState<number>(REST_VIEW.zoom)
  const [pan, setPan] = useState<Pan>({
    x: REST_VIEW.pan.x,
    y: REST_VIEW.pan.y,
  })
  const seenSource = useRef(slide?.src)
  const readySources = useRef(new Set<string>())
  const [readyVersion, setReadyVersion] = useState(0)
  const currentFull = fullSource(slide)
  const previousFull = fullSource(slides[index - 1])
  const nextFull = fullSource(slides[index + 1])
  useEffect(() => {
    const urls = [currentFull, previousFull, nextFull].filter(
      (url): url is string => Boolean(url && !readySources.current.has(url)),
    )
    if (urls.length === 0) return
    const images = urls.map((url) => {
      const image = new Image()
      image.onload = () => {
        readySources.current.add(url)
        setReadyVersion((version) => version + 1)
      }
      image.src = url
      return image
    })
    return () => {
      for (const image of images) image.onload = null
    }
  }, [currentFull, nextFull, previousFull])
  if (seenSource.current !== slide?.src) {
    seenSource.current = slide?.src
    if (zoom !== REST_VIEW.zoom) setZoom(REST_VIEW.zoom)
    if (pan.x !== REST_VIEW.pan.x || pan.y !== REST_VIEW.pan.y) {
      setPan({ x: REST_VIEW.pan.x, y: REST_VIEW.pan.y })
    }
  }

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  const gesture = useRef({
    zoom,
    pan,
    index,
    length: slides.length,
    onIndexChange,
  })
  gesture.current = {
    zoom,
    pan,
    index,
    length: slides.length,
    onIndexChange,
  }

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      setZoom((current) => zoomFromWheel(current, event.deltaY))
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      stage.setPointerCapture(event.pointerId)
      drag.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        panX: gesture.current.pan.x,
        panY: gesture.current.pan.y,
      }
    }
    const onPointerMove = (event: PointerEvent) => {
      const active = drag.current
      if (!active || active.id !== event.pointerId) return
      const next = panFromDrag(
        active,
        { x: event.clientX, y: event.clientY },
        gesture.current.zoom,
      )
      if (next) setPan(next)
    }
    const onPointerUp = (event: PointerEvent) => {
      const active = drag.current
      drag.current = null
      if (!active || active.id !== event.pointerId) return
      const next = indexFromSwipe(
        gesture.current.index,
        gesture.current.length,
        event.clientX - active.x,
        event.clientY - active.y,
        gesture.current.zoom,
      )
      if (next !== null) gesture.current.onIndexChange(next)
    }
    const onDoubleClick = () => {
      setZoom((current) => viewFromDoubleClick(current).zoom)
      setPan({ x: REST_VIEW.pan.x, y: REST_VIEW.pan.y })
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    stage.addEventListener('pointerdown', onPointerDown)
    stage.addEventListener('pointermove', onPointerMove)
    stage.addEventListener('pointerup', onPointerUp)
    stage.addEventListener('dblclick', onDoubleClick)
    return () => {
      stage.removeEventListener('wheel', onWheel)
      stage.removeEventListener('pointerdown', onPointerDown)
      stage.removeEventListener('pointermove', onPointerMove)
      stage.removeEventListener('pointerup', onPointerUp)
      stage.removeEventListener('dblclick', onDoubleClick)
    }
  }, [])

  function go(delta: number) {
    const next = neighborIndex(index, delta, slides.length)
    if (next !== null) onIndexChange(next)
  }

  if (!slide) return null

  return (
    <dialog
      aria-label={slide.alt || 'Photo'}
      className='fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden border-0 bg-white/95 p-0 text-black outline-none backdrop:bg-transparent dark:bg-black/95 dark:text-white'
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') {
          event.preventDefault()
          go(1)
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault()
          go(-1)
        }
      }}
      ref={dialogRef}
    >
      <div
        className='relative flex h-full w-full items-center justify-center'
        ref={stageRef}
      >
        <SlideImage
          alt={slide.alt || 'Photo'}
          fullReady={
            readyVersion >= 0 &&
            Boolean(currentFull && readySources.current.has(currentFull))
          }
          fullSrc={currentFull}
          src={slide.src}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        />
      </div>
      <button
        className={cx(controlClass, 'top-3 right-4 md:right-16')}
        onClick={onClose}
        type='button'
      >
        <X className='size-5' />
      </button>
      <button
        className={cx(
          controlClass,
          'top-1/2 left-4 -translate-y-1/2',
          index === 0 && 'cursor-not-allowed opacity-50',
        )}
        disabled={index === 0}
        onClick={() => go(-1)}
        type='button'
      >
        <ChevronLeft className='size-6' />
      </button>
      <button
        className={cx(
          controlClass,
          'top-1/2 right-4 -translate-y-1/2',
          index === slides.length - 1 && 'cursor-not-allowed opacity-50',
        )}
        disabled={index === slides.length - 1}
        onClick={() => go(1)}
        type='button'
      >
        <ChevronRight className='size-6' />
      </button>
      {footer ? (
        <div className='pointer-events-none fixed bottom-6 left-1/2 z-60 mx-auto hidden max-w-7xl -translate-x-1/2 rounded-2xl border border-white/20 bg-white/80 p-4 shadow-lg backdrop-blur-md transition-all duration-200 md:block dark:border-black/20 dark:bg-black/80'>
          <div className='pointer-events-auto'>{footer}</div>
        </div>
      ) : null}
    </dialog>
  )
}
