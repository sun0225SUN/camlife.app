import type { NextRequest } from 'next/server'
import createMiddleware from 'next-intl/middleware'
import { routing } from '@/shared/i18n'

const handleI18n = createMiddleware(routing)

export default function proxy(request: NextRequest) {
  return handleI18n(request)
}

export const config = {
  matcher: '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
}
