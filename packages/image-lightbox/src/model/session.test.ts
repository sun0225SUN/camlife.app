import { describe, expect, it } from 'vitest'
import {
  indexFromSwipe,
  neighborIndex,
  panFromDrag,
  viewFromDoubleClick,
  zoomFromWheel,
} from './session'

describe('neighborIndex', () => {
  it('moves inside the list and stops at either end', () => {
    expect(neighborIndex(0, -1, 3)).toBeNull()
    expect(neighborIndex(1, 1, 3)).toBe(2)
    expect(neighborIndex(2, 1, 3)).toBeNull()
    expect(neighborIndex(0, 1, 0)).toBeNull()
  })
})

describe('zoomFromWheel', () => {
  it('steps toward the cursor and stays between 1 and 4', () => {
    expect(zoomFromWheel(1, -1)).toBe(1.25)
    expect(zoomFromWheel(1, 1)).toBe(1)
    expect(zoomFromWheel(4, -1)).toBe(4)
    expect(zoomFromWheel(2, 1)).toBe(1.75)
  })
})

describe('viewFromDoubleClick', () => {
  it('toggles between the resting view and double size', () => {
    expect(viewFromDoubleClick(1)).toEqual({ zoom: 2, pan: { x: 0, y: 0 } })
    expect(viewFromDoubleClick(2.5)).toEqual({ zoom: 1, pan: { x: 0, y: 0 } })
  })
})

describe('panFromDrag', () => {
  it('pans only while zoomed in', () => {
    const start = { x: 10, y: 20, panX: 1, panY: 2 }
    expect(panFromDrag(start, { x: 14, y: 25 }, 1)).toBeNull()
    expect(panFromDrag(start, { x: 14, y: 25 }, 2)).toEqual({ x: 5, y: 7 })
  })
})

describe('indexFromSwipe', () => {
  it('turns a horizontal swipe into the next slide and ignores the rest', () => {
    expect(indexFromSwipe(1, 3, -80, 10, 1)).toBe(2)
    expect(indexFromSwipe(1, 3, 80, 10, 1)).toBe(0)
    expect(indexFromSwipe(1, 3, -80, 10, 2)).toBeNull()
    expect(indexFromSwipe(1, 3, -40, 0, 1)).toBeNull()
    expect(indexFromSwipe(1, 3, -80, 70, 1)).toBeNull()
    expect(indexFromSwipe(0, 3, 80, 0, 1)).toBeNull()
  })
})
