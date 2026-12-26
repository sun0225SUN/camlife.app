import { describe, expect, it } from 'vitest'
import { neighborIndex } from './neighbor'

describe('neighborIndex', () => {
  it('moves inside the list and stops at either end', () => {
    expect(neighborIndex(0, -1, 3)).toBeNull()
    expect(neighborIndex(1, 1, 3)).toBe(2)
    expect(neighborIndex(2, 1, 3)).toBeNull()
    expect(neighborIndex(0, 1, 0)).toBeNull()
  })
})
