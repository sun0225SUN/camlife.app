import { randomUUID } from 'node:crypto'
import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '@/shared/api/trpc'
import { db } from '@/shared/db'
import { photos } from '@/shared/db/schema/photos'
import {
  createPhotoUpload,
  deleteStoredObject,
  expectedPublicUrl,
  StorageNotConfiguredError,
} from '@/shared/storage/r2'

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
        .values({ id: randomUUID(), ...record, objectKey: key })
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
