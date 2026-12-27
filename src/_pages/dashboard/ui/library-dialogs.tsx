import { Dialog } from '@base-ui/react/dialog'
import { Download, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FormEvent, useId, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button, buttonVariants } from '@/shared/ui/button'
import { frostedHover, frostedPill } from '@/shared/ui/frosted'
import { Input } from '@/shared/ui/input'
import type { AssetItem } from '../model/asset-loader'
import type { LibraryEditResult } from '../model/assets-store'
import type { LibraryFolder } from '../model/photo-library'

export type LibraryEdit =
  | { kind: 'create' }
  | { kind: 'rename'; asset: AssetItem }
  | { kind: 'rename-category'; category: { id: string; name: string } }
  | { kind: 'move'; asset: AssetItem }

const backdropClass = 'fixed inset-0 z-40 bg-black/55'
const popupClass =
  'border-border bg-background fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border shadow-2xl'

export function LibraryEditDialog({
  edit,
  folders,
  onSubmit,
  onClose,
}: {
  edit: LibraryEdit
  folders: LibraryFolder[]
  onSubmit: (value: string) => LibraryEditResult | Promise<LibraryEditResult>
  onClose: () => void
}) {
  const t = useTranslations('dashboard.assets')
  const [value, setValue] = useState(
    edit.kind === 'rename'
      ? edit.asset.name
      : edit.kind === 'rename-category'
        ? edit.category.name
        : '',
  )
  const [error, setError] = useState<LibraryEditResult>(null)
  const [submitting, setSubmitting] = useState(false)
  const inputId = useId()
  const title = t(`edit.${edit.kind}`)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    try {
      const result = await onSubmit(value)
      if (result) setError(result)
      else onClose()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={backdropClass} />
        <Dialog.Popup
          className={`${popupClass} w-[min(25rem,calc(100%-2rem))] p-5`}
        >
          <Dialog.Title className='font-semibold'>{title}</Dialog.Title>
          <form className='mt-4 flex flex-col gap-3' onSubmit={handleSubmit}>
            <label className='flex flex-col gap-1.5 text-sm' htmlFor={inputId}>
              {edit.kind === 'move' ? t('edit.destination') : t('sort.name')}
              {edit.kind === 'move' ? (
                <select
                  className='border-input bg-background focus-visible:ring-ring h-9 rounded-lg border px-2 text-sm focus-visible:ring-2'
                  id={inputId}
                  onChange={(event) => setValue(event.target.value)}
                  value={value}
                >
                  <option value=''>{t('uncategorized')}</option>
                  {folders.map((folder) => (
                    <option key={folder.path} value={folder.path}>
                      {folder.path}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  id={inputId}
                  maxLength={80}
                  onChange={(event) => setValue(event.target.value)}
                  value={value}
                />
              )}
            </label>
            {error ? (
              <p className='text-destructive text-sm' role='alert'>
                {t(`edit.${error}`)}
              </p>
            ) : null}
            <div className='flex justify-end gap-2'>
              <Dialog.Close
                render={
                  <Button
                    className={cn(frostedPill, frostedHover)}
                    disabled={submitting}
                    variant='ghost'
                  />
                }
              >
                {t('edit.cancel')}
              </Dialog.Close>
              <Button disabled={submitting} type='submit'>
                {title}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function PhotoPreview({
  asset,
  onClose,
}: {
  asset: AssetItem
  onClose: () => void
}) {
  const t = useTranslations('dashboard.assets')

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={backdropClass} />
        <Dialog.Popup
          className={`${popupClass} w-[min(68rem,calc(100%-2rem))]`}
        >
          <div className='border-border flex items-center justify-between gap-3 border-b px-3 py-2'>
            <Dialog.Title className='min-w-0 truncate text-sm font-medium'>
              {asset.name}
            </Dialog.Title>
            <div className='flex gap-1'>
              <a
                aria-label={t('download')}
                className={cn(
                  buttonVariants({ size: 'icon', variant: 'ghost' }),
                  frostedPill,
                  frostedHover,
                )}
                download={asset.name}
                href={asset.url}
                title={t('download')}
              >
                <Download aria-hidden='true' />
              </a>
              <Dialog.Close
                aria-label={t('preview-close')}
                title={t('preview-close')}
                render={
                  <Button
                    className={cn(frostedPill, frostedHover)}
                    size='icon'
                    variant='ghost'
                  />
                }
              >
                <X aria-hidden='true' />
              </Dialog.Close>
            </div>
          </div>
          <div className='bg-muted/50 flex justify-center p-2'>
            {/* biome-ignore lint/performance/noImgElement: local browser object URL */}
            <img
              alt={asset.name}
              className='max-h-[72dvh] object-contain'
              src={asset.url}
            />
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
