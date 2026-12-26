const extensionPattern = /^\.[a-z0-9]{1,8}$/

export function photoObjectKey(id: string, fileName: string) {
  const dot = fileName.lastIndexOf('.')
  const extension = dot === -1 ? '' : fileName.slice(dot).toLowerCase()
  const safeExtension = extensionPattern.test(extension) ? extension : ''
  return `photos/${id}${safeExtension}`
}

export function prefixedKey(prefix: string | undefined, key: string) {
  const trimmed = prefix?.replace(/^\/+|\/+$/g, '')
  return trimmed ? `${trimmed}/${key}` : key
}

export function publicObjectUrl(publicBase: string, key: string) {
  return `${publicBase.replace(/\/+$/, '')}/${key}`
}
