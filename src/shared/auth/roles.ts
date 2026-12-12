export const USER_ROLES = ['super_admin', 'admin', 'member'] as const

export const ASSIGNABLE_USER_ROLES = ['admin', 'member'] as const

export type UserRole = (typeof USER_ROLES)[number]
export type AssignableUserRole = (typeof ASSIGNABLE_USER_ROLES)[number]

export const DEFAULT_USER_ROLE: UserRole = 'member'

export function isUserRole(
  value: string | null | undefined,
): value is UserRole {
  return value === 'super_admin' || value === 'admin' || value === 'member'
}

export function normalizeUserRole(value: string | null | undefined): UserRole {
  return isUserRole(value) ? value : DEFAULT_USER_ROLE
}

export function resolveInitialUserRole(hasExistingUsers: boolean): UserRole {
  return hasExistingUsers ? DEFAULT_USER_ROLE : 'super_admin'
}

export function isSuperAdmin(role: string | null | undefined): boolean {
  return normalizeUserRole(role) === 'super_admin'
}

export function canAccessDashboard(role: string | null | undefined): boolean {
  const normalized = normalizeUserRole(role)
  return normalized === 'super_admin' || normalized === 'admin'
}

export function canManageUsers(role: string | null | undefined): boolean {
  return isSuperAdmin(role)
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
  if (!canManageUsers(input.actorRole)) {
    return { ok: false, reason: 'forbidden' }
  }

  if (input.actorId === input.targetId) {
    return { ok: false, reason: 'cannot_change_self' }
  }

  if (isSuperAdmin(input.targetRole)) {
    return { ok: false, reason: 'cannot_modify_super_admin' }
  }

  if (input.nextRole !== 'admin' && input.nextRole !== 'member') {
    return { ok: false, reason: 'invalid_role' }
  }

  return { ok: true }
}
