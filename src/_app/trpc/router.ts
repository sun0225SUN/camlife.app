import { photosRouter } from '@/_pages/dashboard/api/photos-router'
import { usersRouter } from '@/_pages/dashboard/api/users-router'
import { homeRouter } from '@/_pages/home/api/router'
import { createTRPCRouter } from '@/shared/api/trpc'

export const appRouter = createTRPCRouter({
  home: homeRouter,
  photos: photosRouter,
  users: usersRouter,
})

export type AppRouter = typeof appRouter
