import { TRPCError } from '@trpc/server'
import { asc, eq } from 'drizzle-orm'
import { createTRPCRouter, superAdminProcedure } from '@/shared/api/trpc'
import { db } from '@/shared/db'
import { user } from '@/shared/db/auth-schema'
import { canChangeUserRole, normalizeUserRole } from '../model/roles'
import { updateUserRoleInput } from './users-input'

export const usersRouter = createTRPCRouter({
  list: superAdminProcedure.query(async () => {
    const rows = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
      })
      .from(user)
      .orderBy(asc(user.createdAt))

    return rows.map((row) => ({
      ...row,
      role: normalizeUserRole(row.role),
    }))
  }),

  updateRole: superAdminProcedure
    .input(updateUserRoleInput)
    .mutation(async ({ ctx, input }) => {
      const [target] = await db
        .select({
          id: user.id,
          role: user.role,
        })
        .from(user)
        .where(eq(user.id, input.userId))
        .limit(1)

      if (!target) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
      }

      const check = canChangeUserRole({
        actorId: ctx.session.user.id,
        actorRole: ctx.userRole,
        targetId: target.id,
        targetRole: target.role,
        nextRole: input.role,
      })

      if (!check.ok) {
        throw new TRPCError({
          code: check.reason === 'forbidden' ? 'FORBIDDEN' : 'BAD_REQUEST',
          message: check.reason,
        })
      }

      const [updated] = await db
        .update(user)
        .set({ role: input.role })
        .where(eq(user.id, target.id))
        .returning({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          emailVerified: user.emailVerified,
          createdAt: user.createdAt,
        })

      if (!updated) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
      }

      return {
        ...updated,
        role: normalizeUserRole(updated.role),
      }
    }),
})
