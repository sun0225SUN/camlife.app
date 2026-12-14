import { folderPath } from './photo-library'

function readEntries(reader: FileSystemDirectoryReader) {
  return new Promise<FileSystemEntry[]>((resolve, reject) =>
    reader.readEntries(resolve, reject),
  )
}

export async function readDroppedFiles(transfer: DataTransfer) {
  const fallback = Array.from(transfer.files)
  const entries = Array.from(transfer.items ?? [])
    .filter((item) => item.kind === 'file')
    .map((item) => ({
      entry: item.webkitGetAsEntry?.(),
      file: item.getAsFile(),
    }))

  const files: File[] = []
  const paths = new Map<File, string>()

  async function visit(entry: FileSystemEntry, parent: string) {
    if (entry.isFile) {
      const file = await new Promise<File>((resolve, reject) =>
        (entry as FileSystemFileEntry).file(resolve, reject),
      )
      files.push(file)
      if (parent) paths.set(file, folderPath(parent, file.name))
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader()
      const path = folderPath(parent, entry.name)
      for (
        let batch = await readEntries(reader);
        batch.length > 0;
        batch = await readEntries(reader)
      ) {
        for (const child of batch) await visit(child, path)
      }
    }
  }

  if (!entries.some(({ entry }) => entry?.isDirectory))
    return { files: fallback, paths }

  for (const { entry, file } of entries) {
    if (entry?.isDirectory) await visit(entry, '')
    else if (file) files.push(file)
    else if (entry) await visit(entry, '')
  }
  return { files, paths }
}
