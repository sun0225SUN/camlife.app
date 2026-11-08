import { initTRPC, TRPCError } from '@trpc/server'
import superjson from 'superjson'
import { auth } from '@/shared/auth/index.server'
import {
  DEFAULT_USER_ROLE,
  isAdmin,
  isSuperAdmin,
  isUserRole,
  type UserRole,
} from '@/shared/auth/roles'

function sessionRole(value: string | null | undefined): UserRole {
  return isUserRole(value) ? value : DEFAULT_USER_ROLE
}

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
      userRole: sessionRole(session.user.role),
    },
  })
})

export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!isAdmin(ctx.userRole)) {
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
