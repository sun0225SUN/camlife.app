import { z } from 'zod'
import { ASSIGNABLE_USER_ROLES } from '../model/roles'

export const updateUserRoleInput = z.object({
  userId: z.string().trim().min(1),
  role: z.enum(ASSIGNABLE_USER_ROLES),
})

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleInput>
