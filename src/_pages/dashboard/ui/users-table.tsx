'use client'

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import {
  type CSSProperties,
  createContext,
  type ReactNode,
  useContext,
  useState,
} from 'react'
import { useTRPCClient } from '@/_app/trpc/client'
import { Button } from '@/shared/ui/button'
import { SidebarTrigger } from '@/shared/ui/sidebar'
import { Spinner } from '@/shared/ui/spinner'
import type { AssignableUserRole } from '../model/roles'
import { DashboardUsersSkeleton } from './dashboard-panel-loading'
import './users-table.css'

function cssString(value: string) {
  return `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`
}

function useUsersOptions(currentUserId: string) {
  const client = useTRPCClient()
  return queryOptions({
    queryKey: ['users', 'list', currentUserId],
    queryFn: () => client.users.list.query(),
    staleTime: Infinity,
    gcTime: 0,
    retryOnMount: false,
    retry: false,
  })
}

const CachedViewer = createContext<string | null>(null)

export function UsersCache({
  currentUserId,
  children,
}: {
  currentUserId: string
  children: ReactNode
}) {
  // Keep the list in memory only while this dashboard is mounted, without fetching it.
  const options = useUsersOptions(currentUserId)
  const { data } = useQuery({ ...options, enabled: false })
  return (
    <CachedViewer value={data ? currentUserId : null}>{children}</CachedViewer>
  )
}

export function DashboardUsersLoading() {
  const currentUserId = useContext(CachedViewer)
  if (currentUserId) return <UsersTable currentUserId={currentUserId} />

  return <DashboardUsersSkeleton />
}

export function UsersTable({ currentUserId }: { currentUserId: string }) {
  const t = useTranslations('dashboard')
  const format = useFormatter()
  const client = useTRPCClient()
  const queryClient = useQueryClient()
  const [pendingUserId, setPendingUserId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string>()

  const options = useUsersOptions(currentUserId)
  const usersQuery = useQuery(options)
  const users = usersQuery.data

  const updateRole = useMutation({
    mutationFn: (input: { userId: string; role: AssignableUserRole }) =>
      client.users.updateRole.mutate(input),
    onSuccess: (updated) => {
      setErrorMessage(undefined)
      queryClient.setQueryData(options.queryKey, (rows) =>
        rows?.map((row) => (row.id === updated.id ? updated : row)),
      )
    },
    onError: () => {
      setErrorMessage(t('users-page.update-error'))
    },
    onSettled: () => {
      setPendingUserId(null)
    },
  })

  function handleRoleChange(userId: string, nextRole: AssignableUserRole) {
    setErrorMessage(undefined)
    setPendingUserId(userId)
    updateRole.mutate({ userId, role: nextRole })
  }

  const adminCount =
    users?.filter(
      (item) => item.role === 'super_admin' || item.role === 'admin',
    ).length ?? 0
  const memberCount = users ? users.length - adminCount : 0
  const directoryLabels = {
    '--users-label-role': cssString(t('users-page.col-role')),
    '--users-label-joined': cssString(t('users-page.col-joined')),
    '--users-label-action': cssString(t('users-page.col-action')),
  } satisfies CSSProperties

  return (
    <main className='users-page mx-auto flex h-full min-h-0 w-full max-w-6xl flex-1 flex-col overflow-y-auto px-6 py-8 md:px-10 md:py-10'>
      <header className='flex items-start justify-between gap-4'>
        <div className='min-w-0'>
          <div className='flex items-center gap-2'>
            <SidebarTrigger className='md:hidden' />
            <h1 className='text-3xl font-semibold tracking-tight text-balance'>
              {t('users-page.title')}
            </h1>
          </div>
          <p className='text-muted-foreground mt-2 text-sm text-pretty'>
            {t('users-page.description')}
          </p>
        </div>
        <Button
          className='shrink-0'
          disabled={usersQuery.isFetching || pendingUserId !== null}
          onClick={() => void usersQuery.refetch()}
          size='sm'
          type='button'
          variant='outline'
        >
          {usersQuery.isFetching ? (
            <Spinner />
          ) : (
            <RefreshCw aria-hidden='true' />
          )}
          {t('users-page.refresh')}
        </Button>
      </header>

      <section className='border-border mt-10 rounded-xl border'>
        <header className='flex shrink-0 flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-5 py-5 md:px-6'>
          <div className='min-w-0'>
            <h2 className='text-base font-medium text-balance'>
              {t('users-page.table-title')}
            </h2>
            <p className='text-muted-foreground mt-1 text-sm text-pretty'>
              {t('users-page.table-description')}
            </p>
          </div>
          {users ? (
            <p className='text-muted-foreground flex flex-wrap gap-x-5 gap-y-1 text-sm'>
              <span>
                <span className='text-foreground font-medium tabular-nums'>
                  {users.length}
                </span>{' '}
                {t('users-page.total-users')}
              </span>
              <span>
                <span className='text-foreground font-medium tabular-nums'>
                  {adminCount}
                </span>{' '}
                {t('users-page.admin-count')}
              </span>
              <span>
                <span className='text-foreground font-medium tabular-nums'>
                  {memberCount}
                </span>{' '}
                {t('users-page.user-count')}
              </span>
            </p>
          ) : null}
        </header>

        {usersQuery.isError ? (
          <p
            className='text-destructive px-5 pb-4 text-sm md:px-6'
            role='alert'
          >
            {t('users-page.load-error')}
          </p>
        ) : null}
        {errorMessage ? (
          <p
            className='text-destructive px-5 pb-4 text-sm md:px-6'
            role='alert'
          >
            {errorMessage}
          </p>
        ) : null}
        {usersQuery.isPending ? (
          <p
            className='text-muted-foreground flex items-center gap-2 px-5 pb-6 text-sm md:px-6'
            role='status'
          >
            <Spinner />
            {t('users-page.loading')}
          </p>
        ) : null}
        {users && users.length === 0 ? (
          <p className='text-muted-foreground px-5 pb-8 text-sm md:px-6'>
            {t('users-page.empty')}
          </p>
        ) : null}

        {users && users.length > 0 ? (
          <div className='users-directory'>
            <table style={directoryLabels}>
              <caption className='sr-only' id='users-directory-caption'>
                {t('users-page.table-title')}
              </caption>
              <thead>
                <tr className='text-muted-foreground text-left text-xs'>
                  <th className='px-5 py-3 font-medium md:px-6' scope='col'>
                    {t('users-page.col-user')}
                  </th>
                  <th className='px-4 py-3 font-medium' scope='col'>
                    {t('users-page.col-role')}
                  </th>
                  <th className='px-4 py-3 font-medium' scope='col'>
                    {t('users-page.col-joined')}
                  </th>
                  <th
                    className='px-5 py-3 text-end font-medium md:px-6'
                    scope='col'
                  >
                    {t('users-page.col-action')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => {
                  const isSelf = item.id === currentUserId
                  const isLocked = item.role === 'super_admin' || isSelf
                  const isRowPending = pendingUserId === item.id
                  const nextRole: AssignableUserRole =
                    item.role === 'admin' ? 'user' : 'admin'

                  return (
                    <tr key={item.id}>
                      <th
                        className='px-5 py-3.5 text-left font-medium md:px-6'
                        scope='row'
                      >
                        <span className='inline-flex items-baseline gap-2'>
                          <span>{item.name}</span>
                          {isSelf ? (
                            <span className='text-muted-foreground text-xs font-normal'>
                              {t('users-page.you')}
                            </span>
                          ) : null}
                        </span>
                        <span className='text-muted-foreground mt-0.5 block text-xs font-normal wrap-anywhere'>
                          {item.email}
                        </span>
                      </th>
                      <td className='px-4 py-3.5 text-sm'>
                        {t(`roles.${item.role}`)}
                      </td>
                      <td className='text-muted-foreground px-4 py-3.5 text-sm tabular-nums'>
                        {format.dateTime(new Date(item.createdAt), {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className='px-5 py-3.5 text-end md:px-6'>
                        {isLocked ? (
                          <span className='text-muted-foreground text-sm'>
                            {t('users-page.owner-locked')}
                          </span>
                        ) : (
                          <Button
                            disabled={
                              usersQuery.isFetching || pendingUserId !== null
                            }
                            onClick={() => handleRoleChange(item.id, nextRole)}
                            size='sm'
                            type='button'
                            variant={
                              item.role === 'admin' ? 'outline' : 'default'
                            }
                          >
                            {isRowPending ? <Spinner /> : null}
                            {item.role === 'admin'
                              ? t('users-page.demote-user')
                              : t('users-page.promote-admin')}
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </main>
  )
}
