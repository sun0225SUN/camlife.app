export function destinationForUser() {
  return '/dashboard' as const
}

export function destinationAfterSignIn(_data?: unknown) {
  return destinationForUser()
}
