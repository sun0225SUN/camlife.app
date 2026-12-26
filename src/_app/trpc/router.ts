// Feature procedures register on this router when their module lands.
import { photosRouter } from '@/_pages/dashboard/api/photos-router'
import { usersRouter } from '@/_pages/dashboard/api/users-router'
import { createTRPCRouter } from '@/shared/api/trpc'

export const appRouter = createTRPCRouter({
  photos: photosRouter,
  users: usersRouter,
})

export type AppRouter = typeof appRouter
