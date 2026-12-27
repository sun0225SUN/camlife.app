import {
  boolean,
  index,
  integer,
  pgTable,
  real,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { photoCategories } from './photo-categories'

export const photos = pgTable(
  'photos',
  {
    id: text('id').primaryKey(),
    objectKey: text('object_key').notNull().unique(),
    url: text('url').notNull(),
    blurDataUrl: text('blur_data_url').notNull().default(''),
    compressedUrl: text('compressed_url'),
    fileName: text('file_name').notNull(),
    fileSize: integer('file_size').notNull(),
    compressedSize: integer('compressed_size'),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    rating: integer('rating').notNull().default(0),
    isFavorite: boolean('is_favorite').notNull().default(false),
    visibility: text('visibility').notNull().default('private'),
    categoryId: text('category_id').references(() => photoCategories.id, {
      onDelete: 'set null',
    }),
    width: integer('width'),
    height: integer('height'),
    aspectRatio: real('aspect_ratio'),
    make: text('make'),
    model: text('model'),
    lensModel: text('lens_model'),
    focalLength: real('focal_length'),
    focalLength35mm: real('focal_length_35mm'),
    fNumber: real('f_number'),
    iso: integer('iso'),
    exposureTime: real('exposure_time'),
    exposureCompensation: real('exposure_compensation'),
    latitude: real('latitude'),
    longitude: real('longitude'),
    gpsAltitude: real('gps_altitude'),
    dateTimeOriginal: timestamp('datetime_original', { withTimezone: true }),
    country: text('country'),
    countryCode: text('country_code'),
    region: text('region'),
    city: text('city'),
    district: text('district'),
    fullAddress: text('full_address'),
    placeFormatted: text('place_formatted'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('photos_category_id_idx').on(table.categoryId)],
)
