import { expect, it, vi } from 'vitest'
import { readDroppedFiles } from './asset-drop'

function fileEntry(file: File): FileSystemEntry {
  return {
    name: file.name,
    isFile: true,
    isDirectory: false,
    file: (resolve: (value: File) => void) => resolve(file),
  } as FileSystemFileEntry
}

function directory(
  name: string,
  batches: FileSystemEntry[][],
): FileSystemEntry {
  const readEntries = vi.fn((resolve: (entries: FileSystemEntry[]) => void) => {
    resolve(batches.shift() ?? [])
  })
  return {
    name,
    isFile: false,
    isDirectory: true,
    createReader: () => ({ readEntries }),
  } as unknown as FileSystemDirectoryEntry
}

it('reads nested drops and every directory batch, keeping files dropped beside the folder', async () => {
  const first = new File([''], 'One.jpg')
  const second = new File([''], 'Two.jpg')
  const spare = new File([''], 'Three.jpg')
  const root = directory('Shoot', [
    [directory('Day 1', [[fileEntry(first)]])],
    [fileEntry(second)],
  ])
  const transfer = {
    files: [spare],
    items: [
      { kind: 'file', webkitGetAsEntry: () => root, getAsFile: () => null },
      { kind: 'file', getAsFile: () => spare },
    ],
  } as unknown as DataTransfer

  const result = await readDroppedFiles(transfer)

  expect(result.files).toEqual([first, second, spare])
  expect([...result.paths]).toEqual([
    [first, 'Shoot/Day 1/One.jpg'],
    [second, 'Shoot/Two.jpg'],
  ])
})

it('uses the standard FileList when the browser exposes no directory entries', async () => {
  const file = new File([''], 'One.jpg')
  const transfer = { files: [file], items: [] } as unknown as DataTransfer
  expect(await readDroppedFiles(transfer)).toEqual({
    files: [file],
    paths: new Map(),
  })
})
