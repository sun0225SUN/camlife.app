import { expect, it } from 'vitest'
import { BLOCK_STUDS, bitmapPath, blockFaceColors } from './blocks'

it('draws the studs from the block bitmap', () => {
  const path = bitmapPath(BLOCK_STUDS)
  expect(path).toContain('M7 2h1v1h-1z')
  expect(path).toContain('M23 2h1v1h-1z')
})

it('shades the side of a block more than its top', () => {
  const top = blockFaceColors(4, 'top')
  const right = blockFaceColors(4, 'right')
  expect(top.background).not.toBe(right.background)
})
