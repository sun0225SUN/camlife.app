import type { ReactNode } from 'react'
import { Card, CardDescription, CardHeader } from '@/shared/ui/card'

export function AuthFormCard({
  children,
  title,
  description,
  icon,
}: {
  children: ReactNode
  title: string
  description: string
  icon?: ReactNode
}) {
  return (
    <Card className='w-full gap-0 overflow-hidden rounded-2xl border py-0 text-sm shadow-sm'>
      <CardHeader className='w-full gap-1.5 px-6 pt-8 text-center'>
        {icon && <div className='mb-2 flex justify-center'>{icon}</div>}
        <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
        <CardDescription className='w-full text-sm leading-5'>
          {description}
        </CardDescription>
      </CardHeader>
      {children}
    </Card>
  )
}
