const camlifeIdPattern = /^[a-zA-Z0-9_-]{3,32}$/

export function normalizeCamlifeId(value: string): string | null {
  const normalized = value.trim()
  return camlifeIdPattern.test(normalized) ? normalized : null
}
