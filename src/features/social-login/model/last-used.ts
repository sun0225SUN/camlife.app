const storageKey = 'camlife:last-auth-method'

export const lastAuthMethods = ['google', 'github', 'email'] as const

export type LastAuthMethod = (typeof lastAuthMethods)[number]

export function readLastAuthMethod(): LastAuthMethod | null {
  if (typeof window === 'undefined') return null
  const value = window.localStorage.getItem(storageKey)
  return lastAuthMethods.find((method) => method === value) ?? null
}

export function rememberLastAuthMethod(method: LastAuthMethod) {
  window.localStorage.setItem(storageKey, method)
}
