import { initTRPC, TRPCError } from '@trpc/server'
import superjson from 'superjson'
import { auth } from '@/shared/auth/index.server'
import {
  canAccessDashboard,
  isSuperAdmin,
  normalizeUserRole,
} from '@/shared/auth/roles'

export interface TRPCContext {
  headers: Headers
}

export function createTRPCContext(headers = new Headers()): TRPCContext {
  return { headers }
}

const t = initTRPC.context<TRPCContext>().create({ transformer: superjson })

export const createTRPCRouter = t.router
export const publicProcedure = t.procedure

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  const session = await auth.api.getSession({ headers: ctx.headers })
  if (!session) {
    throw new TRPCError({ code: 'UNAUTHORIZED' })
  }

  return next({
    ctx: {
      ...ctx,
      session,
      userRole: normalizeUserRole(session.user.role),
    },
  })
})

export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!canAccessDashboard(ctx.userRole)) {
    throw new TRPCError({ code: 'FORBIDDEN' })
  }

  return next({ ctx })
})

export const superAdminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!isSuperAdmin(ctx.userRole)) {
    throw new TRPCError({ code: 'FORBIDDEN' })
  }

  return next({ ctx })
})
