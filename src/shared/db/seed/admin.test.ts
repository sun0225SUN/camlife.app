import { expect, it } from 'vitest'
import { DEFAULT_ADMIN } from './admin'

it('ships the public default admin used for the first sign-in', () => {
  expect(DEFAULT_ADMIN).toEqual({
    email: 'admin@camlife.app',
    password: 'camlife',
    name: 'Camlife Admin',
  })
})
