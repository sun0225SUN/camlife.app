import 'server-only'

import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { getSessionCookie } from 'better-auth/cookies'
import { nextCookies } from 'better-auth/next-js'
import { sql } from 'drizzle-orm'
import { headers } from 'next/headers'
import { after } from 'next/server'
import { env } from '@/env'
import { db } from '@/shared/db'
import { authSchema } from '@/shared/db/schema/auth'
import { mailConfigured, sendAuthEmail } from './email'
import { generatedUserIdentifierFields } from './generated-user-fields'
import {
  maxPasswordLength,
  minPasswordLength,
  passwordSchema,
} from './password'
import { buildSocialAuth } from './providers'
import { DEFAULT_USER_ROLE, SUPER_ADMIN_ROLE } from './roles'

const socialAuth = buildSocialAuth({
  googleClientId: env.GOOGLE_CLIENT_ID,
  googleClientSecret: env.GOOGLE_CLIENT_SECRET,
  githubClientId: env.GITHUB_CLIENT_ID,
  githubClientSecret: env.GITHUB_CLIENT_SECRET,
})

export const enabledSocialProviders = socialAuth.providers

async function promoteFirstVerifiedUser(userId: string) {
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext('camlife.first-super-admin'), 1)`,
    )
    await tx.execute(sql`
      update "user"
      set "role" = ${SUPER_ADMIN_ROLE}
      where "id" = ${userId}
        and not exists (
          select 1 from "user" as existing
          where existing."role" = ${SUPER_ADMIN_ROLE}
        )
    `)
  })
}

function scheduleWelcomeEmail(
  user: { email: string; name?: string | null },
  request?: Request,
) {
  if (!mailConfigured) return
  after(async () => {
    try {
      await sendAuthEmail(
        user.email,
        { type: 'welcome', name: user.name ?? undefined },
        request,
      )
    } catch (error) {
      console.error('Welcome email failed', error)
    }
  })
}

export const auth = betterAuth({
  appName: 'Camlife',
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.BETTER_AUTH_URL],
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: authSchema,
  }),
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: DEFAULT_USER_ROLE,
        input: false,
      },
      ...generatedUserIdentifierFields,
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 3600,
    sendResetPassword: ({ user, url }, request) =>
      sendAuthEmail(user.email, { type: 'reset', url }, request),
    async onExistingUserSignUp({ user }, request): Promise<void> {
      if (user.emailVerified) {
        await sendAuthEmail(user.email, { type: 'existing' }, request)
      } else {
        await auth.api.sendVerificationEmail({
          body: { email: user.email },
          request,
        })
      }
    },
    minPasswordLength,
    maxPasswordLength,
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: mailConfigured,
    autoSignInAfterVerification: true,
    expiresIn: 3600,
    sendVerificationEmail: ({ user, url }, request) =>
      sendAuthEmail(user.email, { type: 'verify', url }, request),
    afterEmailVerification: async (user, request) => {
      await promoteFirstVerifiedUser(user.id)
      scheduleWelcomeEmail(user, request)
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user, context) => {
          if (user.emailVerified) {
            await promoteFirstVerifiedUser(user.id)
            scheduleWelcomeEmail(user, context?.request)
          }
        },
      },
    },
  },
  advanced: { backgroundTasks: { handler: (task) => after(task) } },
  hooks: {
    after: createAuthMiddleware(async ({ path, context }) => {
      if (
        !mailConfigured &&
        path === '/sign-in/email' &&
        context.returned instanceof APIError &&
        context.returned.body?.code === 'EMAIL_NOT_VERIFIED'
      ) {
        context.returned = Response.json(
          { message: 'Email unavailable' },
          { status: 503 },
        )
      }
    }),
    before: createAuthMiddleware(async ({ path, body }) => {
      if (
        !mailConfigured &&
        [
          '/sign-up/email',
          '/request-password-reset',
          '/send-verification-email',
        ].includes(path)
      ) {
        throw new APIError('SERVICE_UNAVAILABLE', {
          message: 'Email unavailable',
        })
      }
      if (
        (path === '/sign-up/email' &&
          !passwordSchema.safeParse(body?.password).success) ||
        (path === '/reset-password' &&
          !passwordSchema.safeParse(body?.newPassword).success)
      ) {
        throw new APIError('BAD_REQUEST', {
          message: 'Password does not meet the requirements.',
        })
      }
    }),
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
  const session = await auth.api.getSession({ headers: await headers() })
  if (
    !session ||
    typeof session.user.userId !== 'string' ||
    typeof session.user.camlifeId !== 'string'
  ) {
    return null
  }

  return {
    ...session,
    user: {
      ...session.user,
      userId: session.user.userId,
      camlifeId: session.user.camlifeId,
    },
  }
}

export async function hasValidSession(): Promise<boolean> {
  const requestHeaders = await headers()
  if (getSessionCookie(requestHeaders) === null) return false

  const session = await auth.api.getSession({
    headers: requestHeaders,
    query: { disableRefresh: true },
  })
  return session !== null
}

type AuthSession = NonNullable<typeof auth.$Infer.Session>

export type Session = Omit<AuthSession, 'user'> & {
  user: AuthSession['user'] & { userId: string; camlifeId: string }
}
