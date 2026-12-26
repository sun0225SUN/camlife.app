'use server'

import { and, eq, ne, sql } from 'drizzle-orm'
import { headers } from 'next/headers'
import { z } from 'zod'
import { db } from '@/shared/db'
import { user } from '@/shared/db/schema/auth'
import { createAvatarUpload, expectedPublicUrl } from '@/shared/storage/r2'
import { normalizeCamlifeId } from './camlife-id'
import { auth, getSession } from './server'

const displayNameSchema = z.string().trim().min(1).max(100)
const avatarKeySchema = z
  .string()
  .regex(/^avatars\/[0-9a-f-]{36}(\.[a-z0-9]{1,8})?$/)
const avatarTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
])

export async function updateDisplayName(name: string) {
  const session = await getSession()
  if (!session) return { error: 'unauthorized' as const }
  const parsedName = displayNameSchema.safeParse(name)
  if (!parsedName.success) return { error: 'invalid' as const }
  if (parsedName.data === session.user.name) return { ok: true as const }

  try {
    await auth.api.updateUser({
      body: { name: parsedName.data },
      headers: await headers(),
    })
  } catch {
    return { error: 'failed' as const }
  }

  return { ok: true as const }
}

export async function updateCamlifeId(value: string) {
  const session = await getSession()
  if (!session) return { error: 'unauthorized' as const }
  const camlifeId = normalizeCamlifeId(value)
  if (!camlifeId) return { error: 'invalid' as const }
  if (camlifeId.toLowerCase() === session.user.camlifeId.toLowerCase()) {
    return { ok: true as const, camlifeId: session.user.camlifeId }
  }

  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(
      and(
        ne(user.id, session.user.id),
        sql`lower(${user.camlifeId}) = ${camlifeId.toLowerCase()}`,
      ),
    )
    .limit(1)
  if (existing) return { error: 'taken' as const }

  try {
    await db.update(user).set({ camlifeId }).where(eq(user.id, session.user.id))
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === '23505'
    ) {
      return { error: 'taken' as const }
    }
    return { error: 'failed' as const }
  }

  return { ok: true as const, camlifeId }
}

export async function prepareAvatarUpload(fileName: string, fileType: string) {
  const session = await getSession()
  if (!session) return { error: 'unauthorized' as const }
  if (!avatarTypes.has(fileType)) return { error: 'invalid' as const }

  try {
    return { upload: await createAvatarUpload(fileName, fileType) }
  } catch {
    return { error: 'failed' as const }
  }
}

export async function saveAvatar(key: string, imageUrl: string) {
  const session = await getSession()
  if (!session) return { error: 'unauthorized' as const }
  if (!avatarKeySchema.safeParse(key).success) {
    return { error: 'invalid' as const }
  }

  try {
    if (imageUrl !== expectedPublicUrl(key)) {
      return { error: 'invalid' as const }
    }
    await auth.api.updateUser({
      body: { image: imageUrl },
      headers: await headers(),
    })
  } catch {
    return { error: 'failed' as const }
  }

  return { ok: true as const }
}
