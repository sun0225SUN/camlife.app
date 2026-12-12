import { describe, expect, it } from 'vitest'
import { updateUserRoleInput } from './users-input'

describe('updateUserRoleInput', () => {
  it('accepts assignable roles with a non-empty user id', () => {
    expect(
      updateUserRoleInput.safeParse({ userId: 'user_1', role: 'admin' })
        .success,
    ).toBe(true)
    expect(
      updateUserRoleInput.safeParse({ userId: 'user_1', role: 'member' })
        .success,
    ).toBe(true)
  })

  it('rejects super_admin assignment or blank user ids', () => {
    expect(
      updateUserRoleInput.safeParse({ userId: 'user_1', role: 'super_admin' })
        .success,
    ).toBe(false)
    expect(
      updateUserRoleInput.safeParse({ userId: '   ', role: 'admin' }).success,
    ).toBe(false)
  })
})
