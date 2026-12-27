import { randomUUID } from 'node:crypto'
import { TRPCError } from '@trpc/server'
import { and, asc, count, desc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { env } from '@/env'
import {
  adminProcedure,
  createTRPCRouter,
  protectedProcedure,
} from '@/shared/api/trpc'
import { isAdmin } from '@/shared/auth/roles'
import { db } from '@/shared/db'
import { photoCategories } from '@/shared/db/schema/photo-categories'
import { photos } from '@/shared/db/schema/photos'
import {
  createPhotoUpload,
  deleteStoredObject,
  expectedPublicUrl,
  StorageNotConfiguredError,
} from '@/shared/storage/r2'
import { createPhotoCategoryId } from '../model/photo-category-id'
import { generatePhotoInfo } from '../model/photo-info'

const photoInfoInput = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(2000),
})

function httpsImageUrl(value: string | null) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.toString() : undefined
  } catch {
    return undefined
  }
}

function photoPlace(photo: {
  placeFormatted: string | null
  city: string | null
  region: string | null
  country: string | null
}) {
  const place =
    photo.placeFormatted?.trim() ||
    [photo.city, photo.region, photo.country]
      .map((part) => part?.trim())
      .filter(Boolean)
      .join(', ')
  return place || undefined
}

async function savePhotoInfo(id: string, title: string, description: string) {
  const [photo] = await db
    .update(photos)
    .set({ title, description, updatedAt: new Date() })
    .where(eq(photos.id, id))
    .returning({
      id: photos.id,
      title: photos.title,
      description: photos.description,
    })
  if (!photo) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'Photo not found' })
  }
  return photo
}

const imageType = z
  .string()
  .refine((type) => type.startsWith('image/'), 'Only images can be uploaded')

const optionalNumber = z.number().finite().optional()

const createPhotoInput = z.object({
  key: z.string().startsWith('photos/'),
  url: z.url(),
  fileName: z.string().trim().min(1),
  fileSize: z.number().int().positive(),
  title: z.string().trim().min(1),
  categoryId: z.string().min(1).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  aspectRatio: optionalNumber,
  make: z.string().optional(),
  model: z.string().optional(),
  lensModel: z.string().optional(),
  focalLength: optionalNumber,
  focalLength35mm: optionalNumber,
  fNumber: optionalNumber,
  iso: z.number().int().positive().optional(),
  exposureTime: optionalNumber,
  latitude: optionalNumber,
  longitude: optionalNumber,
  gpsAltitude: optionalNumber,
  dateTimeOriginal: z.date().optional(),
})

function storageError(error: unknown): never {
  if (error instanceof StorageNotConfiguredError) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'Cloudflare R2 is not configured',
    })
  }
  throw new TRPCError({
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Could not store the photo',
  })
}

export const photosRouter = createTRPCRouter({
  list: protectedProcedure.query(({ ctx }) =>
    db
      .select({
        id: photos.id,
        categoryId: photos.categoryId,
        categoryName: photoCategories.name,
        url: photos.url,
        fileName: photos.fileName,
        fileSize: photos.fileSize,
        title: photos.title,
        description: photos.description,
        rating: photos.rating,
        isFavorite: photos.isFavorite,
        width: photos.width,
        height: photos.height,
        compressedUrl: photos.compressedUrl,
        make: photos.make,
        model: photos.model,
        lensModel: photos.lensModel,
        focalLength: photos.focalLength,
        fNumber: photos.fNumber,
        iso: photos.iso,
        exposureTime: photos.exposureTime,
        latitude: photos.latitude,
        longitude: photos.longitude,
        dateTimeOriginal: photos.dateTimeOriginal,
        createdAt: photos.createdAt,
        updatedAt: photos.updatedAt,
      })
      .from(photos)
      .leftJoin(photoCategories, eq(photos.categoryId, photoCategories.id))
      .where(
        isAdmin(ctx.userRole) ? undefined : eq(photos.visibility, 'public'),
      )
      .orderBy(
        desc(sql`coalesce(${photos.dateTimeOriginal}, ${photos.createdAt})`),
      ),
  ),

  categories: createTRPCRouter({
    list: protectedProcedure.query(({ ctx }) => {
      const admin = isAdmin(ctx.userRole)
      return db
        .select({
          id: photoCategories.id,
          name: photoCategories.name,
          count: count(photos.id),
          isDefault: sql<boolean>`${photoCategories.id} = 'featured'`,
        })
        .from(photoCategories)
        .leftJoin(
          photos,
          and(
            eq(photos.categoryId, photoCategories.id),
            admin ? undefined : eq(photos.visibility, 'public'),
          ),
        )
        .groupBy(photoCategories.id)
        .having(admin ? undefined : sql`count(${photos.id}) > 0`)
        .orderBy(asc(photoCategories.createdAt))
    }),

    create: adminProcedure
      .input(z.object({ name: z.string().trim().min(1).max(80) }))
      .mutation(async ({ input }) => {
        const [category] = await db
          .insert(photoCategories)
          .values({ id: createPhotoCategoryId(), name: input.name })
          .onConflictDoNothing({ target: photoCategories.name })
          .returning({ id: photoCategories.id, name: photoCategories.name })
        if (!category) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: 'A category with this name already exists',
          })
        }
        return category
      }),

    rename: adminProcedure
      .input(
        z.object({
          id: z.string().min(1),
          name: z.string().trim().min(1).max(80),
        }),
      )
      .mutation(async ({ input }) => {
        try {
          const [category] = await db
            .update(photoCategories)
            .set({ name: input.name, updatedAt: new Date() })
            .where(eq(photoCategories.id, input.id))
            .returning({ id: photoCategories.id, name: photoCategories.name })
          if (!category) {
            throw new TRPCError({
              code: 'NOT_FOUND',
              message: 'Photo category not found',
            })
          }
          return category
        } catch (error) {
          if (error instanceof TRPCError) throw error
          if (
            error &&
            typeof error === 'object' &&
            'code' in error &&
            error.code === '23505'
          ) {
            throw new TRPCError({
              code: 'CONFLICT',
              message: 'A category with this name already exists',
            })
          }
          throw error
        }
      }),

    movePhoto: adminProcedure
      .input(
        z.object({
          photoId: z.string().min(1),
          categoryId: z.string().min(1).nullable(),
        }),
      )
      .mutation(async ({ input }) => {
        if (input.categoryId) {
          const [category] = await db
            .select({ id: photoCategories.id })
            .from(photoCategories)
            .where(eq(photoCategories.id, input.categoryId))
            .limit(1)
          if (!category) {
            throw new TRPCError({
              code: 'NOT_FOUND',
              message: 'Photo category not found',
            })
          }
        }
        const [photo] = await db
          .update(photos)
          .set({ categoryId: input.categoryId, updatedAt: new Date() })
          .where(eq(photos.id, input.photoId))
          .returning({ id: photos.id })
        if (!photo) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Photo not found' })
        }
        return photo
      }),
  }),

  updateInfo: adminProcedure
    .input(photoInfoInput)
    .mutation(({ input }) =>
      savePhotoInfo(input.id, input.title, input.description),
    ),

  generateInfo: adminProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ input }) => {
      if (!env.DEEPSEEK_API_KEY) {
        throw new TRPCError({
          code: 'PRECONDITION_FAILED',
          message: 'DeepSeek is not configured',
        })
      }
      const [photo] = await db
        .select({
          id: photos.id,
          fileName: photos.fileName,
          url: photos.url,
          compressedUrl: photos.compressedUrl,
          city: photos.city,
          region: photos.region,
          country: photos.country,
          placeFormatted: photos.placeFormatted,
        })
        .from(photos)
        .where(eq(photos.id, input.id))
        .limit(1)
      if (!photo) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Photo not found' })
      }
      const imageUrl =
        httpsImageUrl(photo.compressedUrl) ?? httpsImageUrl(photo.url)
      if (!imageUrl) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Photo has no public image URL',
        })
      }
      let info: { title: string; description: string }
      try {
        info = await generatePhotoInfo({
          imageUrl,
          fileName: photo.fileName,
          place: photoPlace(photo),
        })
      } catch {
        throw new TRPCError({
          code: 'BAD_GATEWAY',
          message: 'Could not write the photo info',
        })
      }
      return savePhotoInfo(photo.id, info.title, info.description)
    }),

  prepareUpload: protectedProcedure
    .input(
      z.object({ fileName: z.string().trim().min(1), fileType: imageType }),
    )
    .mutation(async ({ input }) => {
      try {
        return await createPhotoUpload(input.fileName, input.fileType)
      } catch (error) {
        storageError(error)
      }
    }),

  create: protectedProcedure
    .input(createPhotoInput)
    .mutation(async ({ input }) => {
      let publicUrl: string
      try {
        publicUrl = expectedPublicUrl(input.key)
      } catch (error) {
        storageError(error)
      }
      if (input.url !== publicUrl) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Photo URL does not match Cloudflare R2',
        })
      }

      const { key, ...record } = input
      const [photo] = await db
        .insert(photos)
        .values({
          id: randomUUID(),
          ...record,
          objectKey: key,
        })
        .returning()

      if (!photo) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Could not save the photo',
        })
      }
      return photo
    }),

  deleteStored: protectedProcedure
    .input(z.object({ key: z.string().startsWith('photos/') }))
    .mutation(async ({ input }) => {
      try {
        await deleteStoredObject(input.key)
      } catch (error) {
        storageError(error)
      }
    }),
})
