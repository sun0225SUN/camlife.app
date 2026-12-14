import {
  DEFAULT_USER_ROLE,
  isSuperAdmin,
  isUserRole,
  type UserRole,
} from '@/shared/auth'

export const ASSIGNABLE_USER_ROLES = ['admin', 'user'] as const

export type AssignableUserRole = (typeof ASSIGNABLE_USER_ROLES)[number]

export function normalizeUserRole(value: string | null | undefined): UserRole {
  return isUserRole(value) ? value : DEFAULT_USER_ROLE
}

export type RoleChangeCheckResult =
  | { ok: true }
  | {
      ok: false
      reason:
        | 'forbidden'
        | 'cannot_change_self'
        | 'cannot_modify_super_admin'
        | 'invalid_role'
    }

export function canChangeUserRole(input: {
  actorId: string
  actorRole: string | null | undefined
  targetId: string
  targetRole: string | null | undefined
  nextRole: string
}): RoleChangeCheckResult {
  if (!isSuperAdmin(input.actorRole)) {
    return { ok: false, reason: 'forbidden' }
  }

  if (input.actorId === input.targetId) {
    return { ok: false, reason: 'cannot_change_self' }
  }

  if (isSuperAdmin(input.targetRole)) {
    return { ok: false, reason: 'cannot_modify_super_admin' }
  }

  if (input.nextRole !== 'admin' && input.nextRole !== 'user') {
    return { ok: false, reason: 'invalid_role' }
  }

  return { ok: true }
}
