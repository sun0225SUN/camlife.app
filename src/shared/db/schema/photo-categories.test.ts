import { getTableName } from 'drizzle-orm'
import { getTableConfig } from 'drizzle-orm/pg-core'
import { expect, it } from 'vitest'
import { photoTagAssignments } from './photo-tags'
import { photos } from './photos'

it('allows a photo to have no category or one valid category', () => {
  const config = getTableConfig(photos)
  const categoryId = config.columns.find(
    (column) => column.name === 'category_id',
  )

  expect(categoryId?.notNull).toBe(false)
  expect(categoryId?.default).toBeUndefined()
  expect(
    config.foreignKeys.map((foreignKey) =>
      getTableName(foreignKey.reference().foreignTable),
    ),
  ).toContain('photo_categories')
  expect(
    config.foreignKeys.map((foreignKey) =>
      getTableName(foreignKey.reference().foreignTable),
    ),
  ).not.toContain('user')
})

it('uses a unique photo and tag pair while allowing many tags per photo', () => {
  const config = getTableConfig(photoTagAssignments)
  expect(
    config.primaryKeys.map((primaryKey) =>
      primaryKey.columns.map((column) => column.name),
    ),
  ).toEqual([['photo_id', 'tag_id']])
})
