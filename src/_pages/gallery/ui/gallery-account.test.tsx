import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { AnchorHTMLAttributes, ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../../messages/en.json'
import { GalleryAccountButton } from './gallery-account'

const { session, signOut } = vi.hoisted(() => ({
  session: {
    current: null as {
      user: {
        name: string
        email: string
        image?: string | null
        role?: string | null
      }
    } | null,
  },
  signOut: vi.fn(),
}))

vi.mock('@/shared/auth', () => ({
  signIn: { email: vi.fn(), social: vi.fn() },
  signUp: { email: vi.fn() },
  signOut: () => signOut(),
  isAdmin: (role: string | null | undefined) =>
    role === 'admin' || role === 'super_admin',
  requestPasswordReset: vi.fn(),
  sendVerificationEmail: vi.fn(),
  useSession: () => ({ data: session.current, isPending: false }),
}))

vi.mock('@/shared/i18n/navigation', () => ({
  Link: ({
    children,
    href,
    ...rest
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    children: ReactNode
    href: string
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  getPathname: ({ href }: { href: string }) => href,
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}))

afterEach(() => {
  cleanup()
  session.current = null
  vi.resetAllMocks()
})

function renderButton() {
  render(
    <NextIntlClientProvider locale='en' messages={messages} timeZone='UTC'>
      <GalleryAccountButton providers={[]} />
    </NextIntlClientProvider>,
  )
}

describe('GalleryAccountButton', () => {
  it('opens the sign-in card in a dialog', async () => {
    renderButton()

    fireEvent.click(
      screen.getByRole('button', { name: messages.auth['sign-in'] }),
    )

    await screen.findByRole('heading', { name: messages.auth['sign-in-title'] })
    expect(screen.queryByText(/By continuing, you agree/i)).toBeNull()
  })

  it('opens a menu with sign out for a signed-in visitor', async () => {
    session.current = {
      user: { name: 'Guoqi', email: 'hi@guoqi.dev', role: 'user' },
    }
    renderButton()

    fireEvent.click(screen.getByRole('button', { name: 'Guoqi' }))

    expect(
      await screen.findByRole('menuitem', { name: messages.auth['sign-out'] }),
    ).toBeTruthy()
    expect(
      screen.queryByRole('menuitem', {
        name: messages.commandMenu.dashboard,
      }),
    ).toBeNull()
  })

  it('adds a dashboard item for an admin', async () => {
    session.current = {
      user: { name: 'Guoqi', email: 'hi@guoqi.dev', role: 'admin' },
    }
    renderButton()

    fireEvent.click(screen.getByRole('button', { name: 'Guoqi' }))

    expect(
      await screen.findByRole('menuitem', {
        name: messages.commandMenu.dashboard,
      }),
    ).toBeTruthy()
  })
})
