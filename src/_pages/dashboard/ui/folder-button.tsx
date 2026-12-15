import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import { useAssetsStore } from '../model/assets-store'

export function FolderButton({
  path,
  onOpen,
  className,
  ...props
}: ComponentProps<'button'> & {
  path: string
  onOpen: (path: string) => void
}) {
  const selected = useAssetsStore((state) => state.selectedFolder === path)
  const selectFolder = useAssetsStore((state) => state.selectFolder)
  return (
    <button
      {...props}
      type='button'
      aria-pressed={selected}
      className={cn(
        className,
        'aria-pressed:bg-sky-500/15 aria-pressed:ring-2 aria-pressed:ring-[#0a84ff] aria-pressed:ring-inset',
      )}
      onClick={() => selectFolder(path)}
      onDoubleClick={() => onOpen(path)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return
        event.preventDefault()
        onOpen(path)
      }}
    />
  )
}
