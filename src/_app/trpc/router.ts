// Feature procedures register on this router when their module lands.
import { createTRPCRouter } from '@/shared/api/trpc'

export const appRouter = createTRPCRouter({})

export type AppRouter = typeof appRouter
