import { cn } from '@/shared/lib/cn'
import { Eye } from './eye'
import { MorphingText } from './morphing-text'
import { Spotlight } from './spotlight'
import './not-found.css'

export function NotFoundPage() {
  return (
    <div
      className='relative flex min-h-screen items-center justify-center'
      style={{
        backgroundColor: 'oklch(0.145 0 0)',
        color: 'oklch(0.985 0 0)',
      }}
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-0 bg-size-[40px_40px] select-none',
          'bg-[linear-gradient(to_right,#171717_1px,transparent_1px),linear-gradient(to_bottom,#171717_1px,transparent_1px)]',
        )}
      />
      <Spotlight className='-top-40 left-0 md:-top-20 md:left-60' />
      <div className='flex w-full flex-col items-center justify-center gap-20 px-4'>
        <Eye />
        <MorphingText texts={['404', 'Page Not Found']} />
      </div>
    </div>
  )
}
