import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../../messages/en.json'
import { SignInForm } from './sign-in-form'

const { signInEmail, push, refresh } = vi.hoisted(() => ({
  signInEmail: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/shared/auth', () => ({
  signIn: {
    email: signInEmail,
    social: vi.fn(),
  },
}))

vi.mock('@/shared/i18n/navigation', () => ({
  Link: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
  getPathname: ({ href }: { href: string }) => href,
  useRouter: () => ({ push, refresh }),
}))

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}))

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

describe('SignInForm', () => {
  it('renders an inline alert without crashing when sign-in returns 401', async () => {
    signInEmail.mockResolvedValue({
      data: null,
      error: { status: 401, message: 'Invalid email or password' },
    })

    render(
      <NextIntlClientProvider locale='en' messages={messages} timeZone='UTC'>
        <SignInForm providers={[]} />
      </NextIntlClientProvider>,
    )

    fireEvent.change(screen.getByLabelText(messages.auth.email), {
      target: { value: 'unknown@example.com' },
    })
    fireEvent.change(screen.getByLabelText(messages.auth.password), {
      target: { value: 'WrongPass123' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: messages.auth['sign-in'] }),
    )

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(messages.auth['sign-in-error'])
    expect(push).not.toHaveBeenCalled()
  })
})
