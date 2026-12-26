import 'server-only'

import { randomUUID } from 'node:crypto'
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { env } from '@/env'
import { photoObjectKey, prefixedKey, publicObjectUrl } from './key'

export class StorageNotConfiguredError extends Error {
  constructor() {
    super('Cloudflare R2 is not configured')
    this.name = 'StorageNotConfiguredError'
  }
}

function r2Settings() {
  const endpoint = env.CLOUDFLARE_R2_ENDPOINT
  const bucket = env.CLOUDFLARE_R2_BUCKET
  const accessKeyId = env.CLOUDFLARE_R2_ACCESS_KEY_ID
  const secretAccessKey = env.CLOUDFLARE_R2_SECRET_ACCESS_KEY
  const publicBase = env.CLOUDFLARE_R2_PUBLIC_URL
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !publicBase) {
    return null
  }
  return {
    endpoint,
    bucket,
    accessKeyId,
    secretAccessKey,
    publicBase,
    region: env.CLOUDFLARE_R2_REGION,
    prefix: env.CLOUDFLARE_R2_PREFIX,
  }
}

function clientFor(settings: NonNullable<ReturnType<typeof r2Settings>>) {
  return new S3Client({
    region: settings.region,
    endpoint: settings.endpoint,
    credentials: {
      accessKeyId: settings.accessKeyId,
      secretAccessKey: settings.secretAccessKey,
    },
  })
}

export function requireR2() {
  const settings = r2Settings()
  if (!settings) throw new StorageNotConfiguredError()
  return settings
}

export async function createPhotoUpload(fileName: string, contentType: string) {
  const settings = requireR2()
  const key = photoObjectKey(randomUUID(), fileName)
  const storedKey = prefixedKey(settings.prefix, key)
  const command = new PutObjectCommand({
    Bucket: settings.bucket,
    Key: storedKey,
    ContentType: contentType,
  })
  const signedUrl = await getSignedUrl(clientFor(settings), command, {
    expiresIn: 3600,
  })
  return {
    key,
    signedUrl,
    publicUrl: publicObjectUrl(settings.publicBase, storedKey),
  }
}

export async function createAvatarUpload(
  fileName: string,
  contentType: string,
) {
  const settings = requireR2()
  if (
    !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(
      contentType,
    )
  ) {
    throw new TypeError('Unsupported avatar image type')
  }
  const dot = fileName.lastIndexOf('.')
  const extension = dot === -1 ? '' : fileName.slice(dot).toLowerCase()
  const safeExtension = /^\.[a-z0-9]{1,8}$/.test(extension) ? extension : ''
  const key = `avatars/${randomUUID()}${safeExtension}`
  const storedKey = prefixedKey(settings.prefix, key)
  const command = new PutObjectCommand({
    Bucket: settings.bucket,
    Key: storedKey,
    ContentType: contentType,
  })
  const signedUrl = await getSignedUrl(clientFor(settings), command, {
    expiresIn: 3600,
  })
  return {
    key,
    signedUrl,
    publicUrl: publicObjectUrl(settings.publicBase, storedKey),
  }
}

export async function deleteStoredObject(key: string) {
  const settings = requireR2()
  await clientFor(settings).send(
    new DeleteObjectCommand({
      Bucket: settings.bucket,
      Key: prefixedKey(settings.prefix, key),
    }),
  )
}

export function expectedPublicUrl(key: string) {
  const settings = requireR2()
  return publicObjectUrl(settings.publicBase, prefixedKey(settings.prefix, key))
}
