export { authClient, signIn, signOut, signUp, useSession } from './client'
export {
  ASSIGNABLE_USER_ROLES,
  type AssignableUserRole,
  canAccessDashboard,
  canChangeUserRole,
  canManageUsers,
  DEFAULT_USER_ROLE,
  isSuperAdmin,
  isUserRole,
  normalizeUserRole,
  type RoleChangeCheckResult,
  resolveInitialUserRole,
  USER_ROLES,
  type UserRole,
} from './roles'
