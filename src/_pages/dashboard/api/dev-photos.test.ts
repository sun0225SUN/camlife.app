// @vitest-environment node
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { getDevPhotos } from './dev-photos'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

it('does not serve local photos in production', async () => {
  vi.stubEnv('NODE_ENV', 'production')
  expect((await getDevPhotos()).status).toBe(404)
})

it('returns an empty library without fixtures and only reads visible photos in development', async () => {
  vi.stubEnv('NODE_ENV', 'development')
  const root = await mkdtemp(join(tmpdir(), 'camlife-dev-'))
  const folder = join(root, '.dev-photos')
  vi.spyOn(process, 'cwd').mockReturnValue(root)
  try {
    const missing = await (await getDevPhotos()).formData()
    expect([...missing]).toEqual([])
    await mkdir(folder)
    for (const name of ['sample.JPG', '._duplicate.jpg', 'notes.txt']) {
      await writeFile(join(folder, name), 'test')
    }
    const data = await (await getDevPhotos()).formData()
    expect([...data.values()]).toEqual([
      expect.objectContaining({ name: 'sample.JPG' }),
    ])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
