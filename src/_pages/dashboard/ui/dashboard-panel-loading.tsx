import type { ReactNode } from 'react'
import { Skeleton } from '@/shared/ui/skeleton'

function DashboardContentFrame({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden='true'
      className='h-full min-h-0 min-w-0 flex-1 overflow-y-auto'
    >
      {children}
    </div>
  )
}

export function DashboardOverviewLoading() {
  return (
    <DashboardContentFrame>
      <main className='mx-auto flex w-full max-w-6xl flex-col px-6 py-8 md:px-10 md:py-10'>
        <header className='flex items-center gap-2'>
          <Skeleton className='size-8 rounded-md md:hidden' />
          <Skeleton className='h-9 w-64 max-w-full' />
        </header>
        <Skeleton className='mt-3 h-4 w-80 max-w-full' />
        <section className='border-border mt-10 rounded-xl border px-5 py-5 md:px-6 md:py-6'>
          <header className='flex flex-wrap items-start justify-between gap-x-6 gap-y-3'>
            <div className='flex flex-col gap-2'>
              <Skeleton className='h-5 w-36' />
              <Skeleton className='h-4 w-52 max-w-[55vw]' />
            </div>
            <div className='flex gap-1.5'>
              <Skeleton className='h-7 w-14 rounded-full' />
              <Skeleton className='h-7 w-14 rounded-full' />
            </div>
          </header>
          <Skeleton className='mt-6 h-56 w-full rounded-md' />
        </section>
      </main>
    </DashboardContentFrame>
  )
}

export function DashboardPhotosLoading() {
  return (
    <DashboardContentFrame>
      <section className='bg-background flex h-full min-h-0 flex-col overflow-hidden lg:flex-row'>
        <aside className='border-border hidden w-52 shrink-0 flex-col gap-5 border-r p-4 lg:flex'>
          <Skeleton className='h-7 w-28' />
          <Skeleton className='h-8 w-full rounded-lg' />
          <div className='flex flex-col gap-2'>
            <Skeleton className='h-3 w-16' />
            <Skeleton className='h-8 w-full rounded-lg' />
            <Skeleton className='h-8 w-4/5 rounded-lg' />
            <Skeleton className='h-8 w-3/4 rounded-lg' />
          </div>
          <div className='flex flex-col gap-2'>
            <Skeleton className='h-3 w-20' />
            <Skeleton className='h-8 w-full rounded-lg' />
            <Skeleton className='h-8 w-4/5 rounded-lg' />
          </div>
        </aside>
        <div className='flex min-h-0 min-w-0 flex-1 flex-col'>
          <header className='border-border flex min-h-14 items-center justify-between gap-4 border-b px-4 py-3'>
            <div className='flex min-w-0 items-center gap-3'>
              <Skeleton className='size-8 rounded-full lg:hidden' />
              <Skeleton className='h-5 w-28' />
            </div>
            <div className='flex shrink-0 items-center gap-2'>
              <Skeleton className='hidden h-8 w-32 rounded-full sm:block' />
              <Skeleton className='size-8 rounded-lg' />
              <Skeleton className='size-8 rounded-lg' />
            </div>
          </header>
          <div className='grid flex-1 auto-rows-max grid-cols-2 content-start gap-3 overflow-hidden p-4 sm:grid-cols-3 xl:grid-cols-4'>
            {[
              'photo-1',
              'photo-2',
              'photo-3',
              'photo-4',
              'photo-5',
              'photo-6',
              'photo-7',
              'photo-8',
            ].map((key) => (
              <Skeleton className='aspect-4/3 rounded-xl' key={key} />
            ))}
          </div>
        </div>
      </section>
    </DashboardContentFrame>
  )
}

export function DashboardUsersSkeleton() {
  return (
    <DashboardContentFrame>
      <main className='mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col px-6 py-8 md:px-10 md:py-10'>
        <header className='flex items-start justify-between gap-4'>
          <div className='min-w-0'>
            <div className='flex items-center gap-2'>
              <Skeleton className='size-8 rounded-md md:hidden' />
              <Skeleton className='h-9 w-56 max-w-[50vw]' />
            </div>
            <Skeleton className='mt-3 h-4 w-80 max-w-full' />
          </div>
          <Skeleton className='h-8 w-24 shrink-0 rounded-lg' />
        </header>
        <section className='border-border mt-10 rounded-xl border'>
          <header className='flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-5 py-5 md:px-6'>
            <div className='flex flex-col gap-2'>
              <Skeleton className='h-5 w-32' />
              <Skeleton className='h-4 w-72 max-w-[60vw]' />
            </div>
            <Skeleton className='h-4 w-64 max-w-full' />
          </header>
          <div className='divide-border divide-y'>
            {['user-1', 'user-2', 'user-3', 'user-4', 'user-5', 'user-6'].map(
              (key) => (
                <div
                  className='flex min-h-16 items-center justify-between gap-4 px-5 md:px-6'
                  key={key}
                >
                  <div className='flex min-w-0 flex-col gap-2'>
                    <Skeleton className='h-4 w-32 max-w-[30vw]' />
                    <Skeleton className='h-3 w-44 max-w-[40vw]' />
                  </div>
                  <Skeleton className='hidden h-4 w-16 sm:block' />
                  <Skeleton className='hidden h-4 w-24 sm:block' />
                  <Skeleton className='h-8 w-24 shrink-0 rounded-lg' />
                </div>
              ),
            )}
          </div>
        </section>
      </main>
    </DashboardContentFrame>
  )
}

export function DashboardSettingsSkeleton() {
  return (
    <DashboardContentFrame>
      <main className='mx-auto flex w-full max-w-5xl flex-col gap-8 px-5 py-8 sm:px-8 lg:px-12 lg:py-10'>
        <header className='flex items-start gap-3'>
          <Skeleton className='mt-1 size-8 rounded-md md:hidden' />
          <div className='flex flex-col gap-2'>
            <Skeleton className='h-9 w-48' />
            <Skeleton className='h-5 w-80 max-w-[70vw]' />
          </div>
        </header>
        <Skeleton className='h-9 w-52 rounded-full' />
        <section className='flex flex-col gap-4'>
          <Skeleton className='h-6 w-24' />
          <div className='overflow-hidden rounded-2xl'>
            <Skeleton className='h-64 rounded-none' />
          </div>
        </section>
        <section className='flex flex-col gap-4'>
          <Skeleton className='h-6 w-36' />
          <Skeleton className='h-32 rounded-2xl' />
        </section>
      </main>
    </DashboardContentFrame>
  )
}
