'use server'

import { APIError } from 'better-auth/api'
import { headers } from 'next/headers'
import { z } from 'zod'
import { passwordSchema } from './password'
import { auth, getSession } from './server'

export async function updatePassword(input: {
  currentPassword: string
  newPassword: string
}) {
  const session = await getSession()
  if (!session) return { error: 'unauthorized' as const }
  if (input.currentPassword === input.newPassword)
    return { error: 'same' as const }
  if (!passwordSchema.safeParse(input.newPassword).success) {
    return { error: 'weak' as const }
  }

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: input.currentPassword,
        newPassword: input.newPassword,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    })
  } catch (error) {
    if (error instanceof APIError && error.status === 400) {
      return { error: 'invalid' as const }
    }
    return { error: 'failed' as const }
  }

  return { ok: true as const }
}

export async function requestEmailChange(newEmail: string) {
  const session = await getSession()
  if (!session) return { error: 'unauthorized' as const }
  const email = newEmail.trim().toLowerCase()
  if (!z.email().safeParse(email).success) return { error: 'invalid' as const }
  if (email === session.user.email.toLowerCase())
    return { error: 'same' as const }

  try {
    await auth.api.changeEmail({
      body: { newEmail: email, callbackURL: '/dashboard/settings' },
      headers: await headers(),
    })
  } catch (error) {
    if (error instanceof APIError && error.status === 400) {
      return { error: 'same' as const }
    }
    return { error: 'failed' as const }
  }

  return { ok: true as const }
}
