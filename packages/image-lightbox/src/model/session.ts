export type Point = {
  x: number
  y: number
}

export type Pan = Point

export type DragStart = {
  x: number
  y: number
  panX: number
  panY: number
}

export const REST_VIEW = {
  zoom: 1,
  pan: { x: 0, y: 0 },
} as const

const MIN_ZOOM = 1
const MAX_ZOOM = 4
const ZOOM_STEP = 0.25
const DOUBLE_ZOOM = 2
const SWIPE_MIN_DISTANCE = 64
const SWIPE_AXIS_RATIO = 1.2

export function neighborIndex(index: number, delta: number, length: number) {
  const next = index + delta
  if (length <= 0 || next < 0 || next >= length) return null
  return next
}

export function zoomFromWheel(zoom: number, deltaY: number) {
  const step = deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom + step))
}

export function viewFromDoubleClick(zoom: number) {
  if (zoom > MIN_ZOOM)
    return { zoom: REST_VIEW.zoom, pan: { ...REST_VIEW.pan } }
  return { zoom: DOUBLE_ZOOM, pan: { ...REST_VIEW.pan } }
}

export function panFromDrag(start: DragStart, point: Point, zoom: number) {
  if (zoom <= MIN_ZOOM) return null
  return {
    x: start.panX + point.x - start.x,
    y: start.panY + point.y - start.y,
  }
}

export function indexFromSwipe(
  index: number,
  length: number,
  dx: number,
  dy: number,
  zoom: number,
) {
  if (zoom > MIN_ZOOM) return null
  if (
    Math.abs(dx) <= SWIPE_MIN_DISTANCE ||
    Math.abs(dx) <= Math.abs(dy) * SWIPE_AXIS_RATIO
  ) {
    return null
  }
  return neighborIndex(index, dx < 0 ? 1 : -1, length)
}
