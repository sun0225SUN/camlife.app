import type { ReactNode } from 'react'
import { Card, CardDescription, CardHeader } from '@/shared/ui/card'

export function AuthFormCard({
  children,
  title,
  description,
}: {
  children: ReactNode
  title: string
  description: string
}) {
  return (
    <Card className='w-full overflow-hidden rounded-2xl border pb-0 text-sm shadow-sm'>
      <CardHeader className='gap-2 pt-2 text-center'>
        <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
        <CardDescription className='text-base text-balance wrap-anywhere'>
          {description}
        </CardDescription>
      </CardHeader>
      {children}
    </Card>
  )
}
