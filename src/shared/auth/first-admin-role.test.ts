import { expect, it } from 'vitest'
import { roleAfterVerification } from './first-admin-role'

it('makes the first verified account the super admin', () => {
  expect(roleAfterVerification(false)).toBe('super_admin')
  expect(roleAfterVerification(true)).toBe('user')
})
