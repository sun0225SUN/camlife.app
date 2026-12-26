import { afterEach, expect, it } from 'vitest'
import { readLastAuthMethod, rememberLastAuthMethod } from './last-used'

afterEach(() => {
  window.localStorage.clear()
})

it('remembers the last sign-in method in this browser', () => {
  expect(readLastAuthMethod()).toBeNull()
  rememberLastAuthMethod('google')
  expect(readLastAuthMethod()).toBe('google')
  rememberLastAuthMethod('email')
  expect(readLastAuthMethod()).toBe('email')
})
