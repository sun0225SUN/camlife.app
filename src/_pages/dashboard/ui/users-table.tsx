'use client'

import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { Crown, Shield, UserCheck, Users } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'
import { useTRPC } from '@/_app/trpc/client'
import type { AssignableUserRole, UserRole } from '@/shared/auth'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card'
import { Spinner } from '@/shared/ui/spinner'

function RoleBadge({ role, label }: { role: UserRole; label: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        role === 'super_admin' && 'bg-primary text-primary-foreground',
        role === 'admin' && 'bg-secondary text-secondary-foreground',
        role === 'member' && 'bg-muted text-muted-foreground',
      )}
    >
      {role === 'super_admin' ? (
        <Crown aria-hidden='true' className='size-3' />
      ) : role === 'admin' ? (
        <Shield aria-hidden='true' className='size-3' />
      ) : null}
      {label}
    </span>
  )
}

export function UsersTable({ currentUserId }: { currentUserId: string }) {
  const t = useTranslations('dashboard')
  const format = useFormatter()
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const [pendingUserId, setPendingUserId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string>()

  const usersQuery = useSuspenseQuery(trpc.users.list.queryOptions())
  const users = usersQuery.data

  const updateRole = useMutation(
    trpc.users.updateRole.mutationOptions({
      onSuccess: async () => {
        setErrorMessage(undefined)
        await queryClient.invalidateQueries({
          queryKey: trpc.users.list.queryKey(),
        })
      },
      onError: () => {
        setErrorMessage(t('users-page.update-error'))
      },
      onSettled: () => {
        setPendingUserId(null)
      },
    }),
  )

  function handleRoleChange(userId: string, nextRole: AssignableUserRole) {
    setErrorMessage(undefined)
    setPendingUserId(userId)
    updateRole.mutate({ userId, role: nextRole })
  }

  const adminCount = users.filter(
    (item) => item.role === 'super_admin' || item.role === 'admin',
  ).length
  const memberCount = users.length - adminCount

  return (
    <div className='flex flex-col gap-6 p-5 sm:p-8'>
      <div className='flex flex-col gap-1'>
        <h2 className='text-2xl font-semibold tracking-tight'>
          {t('users-page.title')}
        </h2>
        <p className='text-muted-foreground text-sm'>
          {t('users-page.description')}
        </p>
      </div>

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
            <p className='text-2xl font-semibold tabular-nums'>{adminCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardDescription>{t('users-page.member-count')}</CardDescription>
            <UserCheck
              aria-hidden='true'
              className='text-muted-foreground size-4'
            />
          </CardHeader>
          <CardContent>
            <p className='text-2xl font-semibold tabular-nums'>{memberCount}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('users-page.table-title')}</CardTitle>
          <CardDescription>{t('users-page.table-description')}</CardDescription>
        </CardHeader>
        <CardContent>
          {errorMessage ? (
            <p className='text-destructive mb-4 text-sm' role='alert'>
              {errorMessage}
            </p>
          ) : null}

          {users.length === 0 ? (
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
                      item.role === 'admin' ? 'member' : 'admin'

                    return (
                      <tr key={item.id}>
                        <td className='py-3.5 pr-4'>
                          <div className='flex items-center gap-2'>
                            <span className='font-medium'>{item.name}</span>
                            {isSelf ? (
                              <span className='bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-[11px]'>
                                {t('users-page.you')}
                              </span>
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
                              disabled={pendingUserId !== null}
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
                                t('users-page.demote-member')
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
          )}
        </CardContent>
      </Card>
    </div>
  )
}
