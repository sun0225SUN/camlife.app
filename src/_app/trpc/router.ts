// Feature procedures register on this router when their module lands.
import { usersRouter } from '@/_pages/dashboard/api/users-router'
import { createTRPCRouter } from '@/shared/api/trpc'

export const appRouter = createTRPCRouter({
  users: usersRouter,
})

export type AppRouter = typeof appRouter
