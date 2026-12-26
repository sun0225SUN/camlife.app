'use client'

import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { neighborIndex } from './neighbor'

export interface LightboxSlide {
  src: string
  alt: string
}

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

const controlClass =
  'absolute z-50 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 hover:scale-110 active:scale-95 border-black/20 bg-white/30 text-black hover:bg-white/50 dark:border-white/20 dark:bg-black/30 dark:text-white dark:hover:bg-black/50'

export function Lightbox({
  slides,
  index,
  onIndexChange,
  onClose,
  footer,
}: {
  slides: readonly LightboxSlide[]
  index: number
  onIndexChange: (index: number) => void
  onClose: () => void
  footer?: ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{
    id: number
    x: number
    y: number
    panX: number
    panY: number
  } | null>(null)
  const slide = slides[index]
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const seenSource = useRef(slide?.src)
  if (seenSource.current !== slide?.src) {
    seenSource.current = slide?.src
    if (zoom !== 1) setZoom(1)
    if (pan.x !== 0 || pan.y !== 0) setPan({ x: 0, y: 0 })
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
      setZoom((current) =>
        Math.min(4, Math.max(1, current + (event.deltaY < 0 ? 0.25 : -0.25))),
      )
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
      if (!active || active.id !== event.pointerId || gesture.current.zoom <= 1)
        return
      setPan({
        x: active.panX + event.clientX - active.x,
        y: active.panY + event.clientY - active.y,
      })
    }
    const onPointerUp = (event: PointerEvent) => {
      const active = drag.current
      drag.current = null
      if (!active || active.id !== event.pointerId || gesture.current.zoom > 1)
        return
      const dx = event.clientX - active.x
      const dy = event.clientY - active.y
      if (Math.abs(dx) <= 64 || Math.abs(dx) <= Math.abs(dy) * 1.2) return
      const next = neighborIndex(
        gesture.current.index,
        dx < 0 ? 1 : -1,
        gesture.current.length,
      )
      if (next !== null) gesture.current.onIndexChange(next)
    }
    const onDoubleClick = () => {
      setZoom((current) => (current > 1 ? 1 : 2))
      setPan({ x: 0, y: 0 })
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
        {/* Plain img: this package is not a Next.js module, and slides may be object URLs. */}
        {/* biome-ignore lint/performance/noImgElement: framework-agnostic package */}
        <img
          alt={slide.alt || 'Photo'}
          className='max-h-[70vh] max-w-full object-contain select-none'
          draggable={false}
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
