import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export function NavLabel({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'shrink-0 whitespace-nowrap motion-safe:transition-[translate,opacity] motion-safe:delay-75 motion-safe:duration-200 motion-safe:ease-out',
        'group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:-translate-x-2 group-data-[collapsible=icon]:opacity-0 motion-safe:group-data-[collapsible=icon]:delay-0 motion-safe:group-data-[collapsible=icon]:duration-150',
        className,
      )}
    >
      {children}
    </span>
  )
}
