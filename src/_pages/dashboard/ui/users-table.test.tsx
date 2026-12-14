import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import messages from '../../../../messages/en.json'
import { DashboardUsersLoading, UsersCache, UsersTable } from './users-table'

const { listUsers, updateRole } = vi.hoisted(() => ({
  listUsers: vi.fn(),
  updateRole: vi.fn(),
}))

vi.mock('@/_app/trpc/client', () => ({
  useTRPCClient: () => ({
    users: {
      list: { query: listUsers },
      updateRole: { mutate: updateRole },
    },
  }),
}))

vi.mock('@/shared/ui/sidebar', () => ({ SidebarTrigger: () => null }))

function Providers({
  children,
  client,
}: {
  children: ReactNode
  client: QueryClient
}) {
  return (
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale='en' messages={messages} timeZone='UTC'>
        <UsersCache currentUserId='owner'>{children}</UsersCache>
      </NextIntlClientProvider>
    </QueryClientProvider>
  )
}

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

it('shows the panel during the first fetch, reuses cached users on return, and refreshes on demand', async () => {
  const user = {
    id: 'owner',
    name: 'Account Owner',
    email: 'owner@example.test',
    role: 'super_admin',
    createdAt: new Date('2026-12-01T00:00:00Z'),
  }
  const initialUsers = Promise.withResolvers<(typeof user)[]>()
  const refreshedUsers = Promise.withResolvers<(typeof user)[]>()
  listUsers
    .mockReturnValueOnce(initialUsers.promise)
    .mockReturnValueOnce(refreshedUsers.promise)

  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 0 } },
  })
  const { rerender } = render(
    <Providers client={client}>
      <UsersTable currentUserId={user.id} />
    </Providers>,
  )
  const copy = messages.dashboard['users-page']
  expect(screen.getByRole('heading', { name: copy.title })).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe(copy.loading)

  initialUsers.resolve([user])
  await screen.findByText(user.name)

  rerender(<Providers client={client}>Photos</Providers>)
  expect(client.getQueryCache().getAll()[0].getObserversCount()).toBe(1)
  rerender(
    <Providers client={client}>
      <DashboardUsersLoading />
    </Providers>,
  )
  expect(screen.getByText(user.name)).toBeTruthy()
  expect(screen.queryByRole('status')).toBeNull()
  rerender(
    <Providers client={client}>
      <UsersTable currentUserId={user.id} />
    </Providers>,
  )
  expect(screen.getByText(user.name)).toBeTruthy()
  expect(listUsers).toHaveBeenCalledTimes(1)

  fireEvent.click(screen.getByRole('button', { name: copy.refresh }))
  expect(listUsers).toHaveBeenCalledTimes(2)
  expect(screen.getByText(user.name)).toBeTruthy()

  refreshedUsers.resolve([{ ...user, name: 'Updated Owner' }])
  await screen.findByText('Updated Owner')
  expect(screen.queryByText(user.name)).toBeNull()
})

it('waits for Users to open and applies a role change without reloading the list', async () => {
  const account = {
    id: 'account',
    name: 'Team Member',
    email: 'member@example.test',
    role: 'user',
    createdAt: new Date('2026-12-01T00:00:00Z'),
  }
  listUsers.mockResolvedValue([account])
  updateRole.mockResolvedValue({ ...account, role: 'admin' })
  const client = new QueryClient()
  const { rerender } = render(<Providers client={client}>Assets</Providers>)
  expect(listUsers).not.toHaveBeenCalled()
  rerender(
    <Providers client={client}>
      <UsersTable currentUserId='owner' />
    </Providers>,
  )
  const copy = messages.dashboard['users-page']
  fireEvent.click(
    await screen.findByRole('button', { name: copy['promote-admin'] }),
  )
  await screen.findByRole('button', { name: copy['demote-user'] })
  expect(updateRole).toHaveBeenCalledWith({
    userId: account.id,
    role: 'admin',
  })
  expect(listUsers).toHaveBeenCalledTimes(1)
})
