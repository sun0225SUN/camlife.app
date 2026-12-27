import { expect, it } from 'vitest'
import { createPhotoCategoryId } from './photo-category-id'

it('creates eight-character alphanumeric category ids', () => {
  const id = createPhotoCategoryId()
  expect(id).toMatch(/^[a-zA-Z0-9]{8}$/)
})
