import { describe, expect, it } from 'vitest'
import {
  canAccessDashboard,
  canChangeUserRole,
  canManageUsers,
  isSuperAdmin,
  normalizeUserRole,
  resolveInitialUserRole,
} from './roles'

describe('user roles', () => {
  it('assigns super_admin to the first user and member to subsequent users', () => {
    expect(resolveInitialUserRole(false)).toBe('super_admin')
    expect(resolveInitialUserRole(true)).toBe('member')
  })

  it('normalizes unknown or missing roles to member', () => {
    expect(normalizeUserRole('super_admin')).toBe('super_admin')
    expect(normalizeUserRole('admin')).toBe('admin')
    expect(normalizeUserRole('member')).toBe('member')
    expect(normalizeUserRole('guest')).toBe('member')
    expect(normalizeUserRole(null)).toBe('member')
    expect(normalizeUserRole(undefined)).toBe('member')
  })

  it('restricts dashboard access to administrators', () => {
    expect(canAccessDashboard('super_admin')).toBe(true)
    expect(canAccessDashboard('admin')).toBe(true)
    expect(canAccessDashboard('member')).toBe(false)
    expect(canAccessDashboard(undefined)).toBe(false)
  })

  it('restricts user management to super_admin only', () => {
    expect(isSuperAdmin('super_admin')).toBe(true)
    expect(canManageUsers('super_admin')).toBe(true)
    expect(canManageUsers('admin')).toBe(false)
    expect(canManageUsers('member')).toBe(false)
  })

  it('validates role change permissions and guards', () => {
    expect(
      canChangeUserRole({
        actorId: 'u1',
        actorRole: 'super_admin',
        targetId: 'u2',
        targetRole: 'member',
        nextRole: 'admin',
      }),
    ).toEqual({ ok: true })

    expect(
      canChangeUserRole({
        actorId: 'u1',
        actorRole: 'super_admin',
        targetId: 'u2',
        targetRole: 'admin',
        nextRole: 'member',
      }),
    ).toEqual({ ok: true })

    expect(
      canChangeUserRole({
        actorId: 'u2',
        actorRole: 'admin',
        targetId: 'u3',
        targetRole: 'member',
        nextRole: 'admin',
      }),
    ).toEqual({ ok: false, reason: 'forbidden' })

    expect(
      canChangeUserRole({
        actorId: 'u1',
        actorRole: 'super_admin',
        targetId: 'u1',
        targetRole: 'super_admin',
        nextRole: 'admin',
      }),
    ).toEqual({ ok: false, reason: 'cannot_change_self' })

    expect(
      canChangeUserRole({
        actorId: 'u1',
        actorRole: 'super_admin',
        targetId: 'u2',
        targetRole: 'super_admin',
        nextRole: 'admin',
      }),
    ).toEqual({ ok: false, reason: 'cannot_modify_super_admin' })

    expect(
      canChangeUserRole({
        actorId: 'u1',
        actorRole: 'super_admin',
        targetId: 'u2',
        targetRole: 'member',
        nextRole: 'super_admin',
      }),
    ).toEqual({ ok: false, reason: 'invalid_role' })
  })
})
