import { DEFAULT_USER_ROLE, SUPER_ADMIN_ROLE, type UserRole } from './roles'

export function roleAfterVerification(hasSuperAdmin: boolean): UserRole {
  return hasSuperAdmin ? DEFAULT_USER_ROLE : SUPER_ADMIN_ROLE
}
