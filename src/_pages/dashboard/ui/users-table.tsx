'use client'

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { Crown, RefreshCw, Shield, UserCheck, Users } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import { createContext, type ReactNode, useContext, useState } from 'react'
import { useTRPCClient } from '@/_app/trpc/client'
import type { UserRole } from '@/shared/auth'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card'
import { SidebarTrigger } from '@/shared/ui/sidebar'
import { Spinner } from '@/shared/ui/spinner'
import type { AssignableUserRole } from '../model/roles'
import { DashboardUsersSkeleton } from './dashboard-panel-loading'

function RoleBadge({ role, label }: { role: UserRole; label: string }) {
  return (
    <Badge
      variant={
        role === 'super_admin'
          ? 'default'
          : role === 'admin'
            ? 'secondary'
            : 'outline'
      }
    >
      {role === 'super_admin' ? (
        <Crown aria-hidden='true' data-icon='inline-start' />
      ) : role === 'admin' ? (
        <Shield aria-hidden='true' data-icon='inline-start' />
      ) : null}
      {label}
    </Badge>
  )
}

function UsersPanel({
  actions,
  children,
}: {
  actions?: ReactNode
  children: ReactNode
}) {
  const t = useTranslations('dashboard.users-page')

  return (
    <div className='flex h-full min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-5 sm:p-8'>
      <div className='flex items-start justify-between gap-3'>
        <div className='flex items-start gap-2'>
          <SidebarTrigger className='mt-0.5 -ml-1 md:hidden' />
          <div className='flex flex-col gap-1'>
            <h2 className='text-2xl font-semibold tracking-tight'>
              {t('title')}
            </h2>
            <p className='text-muted-foreground text-sm'>{t('description')}</p>
          </div>
        </div>
        {actions}
      </div>
      {children}
    </div>
  )
}

function UsersLoading() {
  const t = useTranslations('dashboard.users-page')

  return (
    <p
      className='text-muted-foreground flex items-center gap-2 py-4 text-sm'
      role='status'
    >
      <Spinner />
      {t('loading')}
    </p>
  )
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

  return (
    <UsersPanel
      actions={
        <Button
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
      }
    >
      {users ? (
        <div className='grid gap-4 sm:grid-cols-3'>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between pb-2'>
              <CardDescription>{t('users-page.total-users')}</CardDescription>
              <Users
                aria-hidden='true'
                className='text-muted-foreground size-4'
              />
            </CardHeader>
            <CardContent>
              <p className='text-2xl font-semibold tabular-nums'>
                {users.length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between pb-2'>
              <CardDescription>{t('users-page.admin-count')}</CardDescription>
              <Shield
                aria-hidden='true'
                className='text-muted-foreground size-4'
              />
            </CardHeader>
            <CardContent>
              <p className='text-2xl font-semibold tabular-nums'>
                {adminCount}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between pb-2'>
              <CardDescription>{t('users-page.user-count')}</CardDescription>
              <UserCheck
                aria-hidden='true'
                className='text-muted-foreground size-4'
              />
            </CardHeader>
            <CardContent>
              <p className='text-2xl font-semibold tabular-nums'>
                {users.length - adminCount}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{t('users-page.table-title')}</CardTitle>
          <CardDescription>{t('users-page.table-description')}</CardDescription>
        </CardHeader>
        <CardContent>
          {usersQuery.isError ? (
            <p className='text-destructive mb-4 text-sm' role='alert'>
              {t('users-page.load-error')}
            </p>
          ) : null}
          {errorMessage ? (
            <p className='text-destructive mb-4 text-sm' role='alert'>
              {errorMessage}
            </p>
          ) : null}

          {usersQuery.isPending ? <UsersLoading /> : null}
          {users &&
            (users.length === 0 ? (
              <p className='text-muted-foreground py-8 text-center text-sm'>
                {t('users-page.empty')}
              </p>
            ) : (
              <div className='overflow-x-auto'>
                <table className='w-full border-collapse text-left text-sm'>
                  <thead>
                    <tr className='text-muted-foreground border-b text-xs'>
                      <th className='pb-3 font-medium'>
                        {t('users-page.col-user')}
                      </th>
                      <th className='px-4 pb-3 font-medium'>
                        {t('users-page.col-role')}
                      </th>
                      <th className='px-4 pb-3 font-medium'>
                        {t('users-page.col-joined')}
                      </th>
                      <th className='pb-3 text-right font-medium'>
                        {t('users-page.col-action')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className='divide-y'>
                    {users.map((item) => {
                      const isSelf = item.id === currentUserId
                      const isLocked = item.role === 'super_admin' || isSelf
                      const isRowPending = pendingUserId === item.id
                      const nextRole: AssignableUserRole =
                        item.role === 'admin' ? 'user' : 'admin'

                      return (
                        <tr key={item.id}>
                          <td className='py-3.5 pr-4'>
                            <div className='flex items-center gap-2'>
                              <span className='font-medium'>{item.name}</span>
                              {isSelf ? (
                                <Badge variant='secondary'>
                                  {t('users-page.you')}
                                </Badge>
                              ) : null}
                            </div>
                            <p className='text-muted-foreground text-xs'>
                              {item.email}
                            </p>
                          </td>
                          <td className='px-4 py-3.5'>
                            <RoleBadge
                              label={t(`roles.${item.role}`)}
                              role={item.role}
                            />
                          </td>
                          <td className='text-muted-foreground px-4 py-3.5 text-xs tabular-nums'>
                            {format.dateTime(new Date(item.createdAt), {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </td>
                          <td className='py-3.5 pl-4 text-right'>
                            {isLocked ? (
                              <span className='text-muted-foreground text-xs'>
                                {t('users-page.owner-locked')}
                              </span>
                            ) : (
                              <Button
                                disabled={
                                  usersQuery.isFetching ||
                                  pendingUserId !== null
                                }
                                onClick={() =>
                                  handleRoleChange(item.id, nextRole)
                                }
                                size='sm'
                                type='button'
                                variant={
                                  item.role === 'admin' ? 'outline' : 'default'
                                }
                              >
                                {isRowPending ? (
                                  <Spinner />
                                ) : item.role === 'admin' ? (
                                  t('users-page.demote-user')
                                ) : (
                                  t('users-page.promote-admin')
                                )}
                              </Button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ))}
        </CardContent>
      </Card>
    </UsersPanel>
  )
}
