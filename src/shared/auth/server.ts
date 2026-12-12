import 'server-only'

import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { nextCookies } from 'better-auth/next-js'
import { headers } from 'next/headers'
import { env } from '@/env'
import { db } from '@/shared/db'
import { authSchema } from '@/shared/db/auth-schema'
import { buildSocialAuth } from './providers'
import { DEFAULT_USER_ROLE, resolveInitialUserRole } from './roles'

const socialAuth = buildSocialAuth({
  googleClientId: env.GOOGLE_CLIENT_ID,
  googleClientSecret: env.GOOGLE_CLIENT_SECRET,
  githubClientId: env.GITHUB_CLIENT_ID,
  githubClientSecret: env.GITHUB_CLIENT_SECRET,
})

export const enabledSocialProviders = socialAuth.providers

export const auth = betterAuth({
  appName: 'Camlife',
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.BETTER_AUTH_URL],
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: authSchema,
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 8,
  },
  user: {
    changeEmail: {
      enabled: false,
    },
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: DEFAULT_USER_ROLE,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const [existingUser] = await db
            .select({ id: authSchema.user.id })
            .from(authSchema.user)
            .limit(1)

          return {
            data: {
              ...user,
              role: resolveInitialUserRole(Boolean(existingUser)),
            },
          }
        },
      },
    },
  },
  socialProviders: socialAuth.socialProviders,
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: socialAuth.providers,
    },
  },
  plugins: [nextCookies()],
})

export async function getSession() {
  return auth.api.getSession({ headers: await headers() })
}

export type Session = typeof auth.$Infer.Session
