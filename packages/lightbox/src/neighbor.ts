export function neighborIndex(index: number, delta: number, length: number) {
  const next = index + delta
  if (length <= 0 || next < 0 || next >= length) return null
  return next
}
