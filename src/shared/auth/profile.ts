'use server'

import { headers } from 'next/headers'
import { z } from 'zod'
import { createAvatarUpload, expectedPublicUrl } from '@/shared/storage/r2'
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
