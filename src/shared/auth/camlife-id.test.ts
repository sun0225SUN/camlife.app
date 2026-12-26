import { expect, it } from 'vitest'
import { normalizeCamlifeId } from './camlife-id'

it('trims a valid Camlife ID and allows letters, numbers, underscores, and hyphens', () => {
  expect(normalizeCamlifeId('  Guoqi_Sun-2  ')).toBe('Guoqi_Sun-2')
})

it('requires between 3 and 32 allowed characters', () => {
  expect(normalizeCamlifeId('ab')).toBeNull()
  expect(normalizeCamlifeId('a'.repeat(33))).toBeNull()
  expect(normalizeCamlifeId('not a valid id')).toBeNull()
})
