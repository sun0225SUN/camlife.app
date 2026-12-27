'use client'

import { Check, Heart, Plus, Sparkles, Star, X } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import { type FormEvent, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { frostedHover, frostedPill } from '@/shared/ui/frosted'
import { Input } from '@/shared/ui/input'
import { Separator } from '@/shared/ui/separator'
import { formatDimensions, formatFileSize } from '../model/asset-exif'
import type { AssetFlag, AssetItem } from '../model/asset-loader'
import { photoInfoError, usePhotoInfo } from '../model/use-photo-info'

function InspectorSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className='flex flex-col gap-2.5'>
      <h3 className='text-muted-foreground text-[11px] font-medium tracking-wider uppercase'>
        {title}
      </h3>
      {children}
    </section>
  )
}

function InspectorRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className='flex items-baseline justify-between gap-3 text-xs'>
      <span className='text-muted-foreground shrink-0'>{label}</span>
      <span
        className='text-foreground truncate text-right font-medium tabular-nums'
        title={value}
      >
        {value || '—'}
      </span>
    </div>
  )
}

export function AssetInspector({
  asset,
  onSetRating,
  onSetFlag,
  onSetTitle,
  onSetDescription,
  onAddTag,
  onRemoveTag,
}: {
  asset: AssetItem
  onSetRating: (id: string, rating: number) => void
  onSetFlag: (id: string, flag: AssetFlag) => void
  onSetTitle: (id: string, title: string) => void
  onSetDescription: (id: string, description: string) => void
  onAddTag: (id: string, tag: string) => void
  onRemoveTag: (id: string, tag: string) => void
}) {
  const t = useTranslations('dashboard.assets.inspector')
  const format = useFormatter()
  const [addingTag, setAddingTag] = useState(false)
  const [tagDraft, setTagDraft] = useState('')
  const [copiedHex, setCopiedHex] = useState<string | null>(null)
  const [title, setTitle] = useState(asset.title)
  const [description, setDescription] = useState(asset.description)
  const [infoError, setInfoError] = useState<
    'save-error' | 'generate-error' | 'missing-api-key' | null
  >(null)
  const [generating, setGenerating] = useState(false)
  const photoInfo = usePhotoInfo((id, info) => {
    onSetTitle(id, info.title)
    onSetDescription(id, info.description)
  })
  const stored = !asset.url.startsWith('blob:')

  // Keep the preview mounted, but never carry a draft into another photo.
  const [editingId, setEditingId] = useState(asset.id)
  if (editingId !== asset.id) {
    setEditingId(asset.id)
    setTitle(asset.title)
    setDescription(asset.description)
    setInfoError(null)
    setGenerating(false)
    setAddingTag(false)
    setTagDraft('')
    setCopiedHex(null)
  }

  async function saveInfo(nextTitle: string, nextDescription: string) {
    const trimmedTitle = nextTitle.trim()
    const trimmedDescription = nextDescription.trim()
    if (!trimmedTitle) {
      setTitle(asset.title)
      return
    }
    if (!stored) {
      onSetTitle(asset.id, trimmedTitle)
      onSetDescription(asset.id, trimmedDescription)
      return
    }
    if (
      trimmedTitle === asset.title &&
      trimmedDescription === asset.description
    ) {
      return
    }
    try {
      await photoInfo.save(asset.id, {
        title: trimmedTitle,
        description: trimmedDescription,
      })
      setInfoError(null)
    } catch {
      setInfoError('save-error')
    }
  }

  async function generateInfo() {
    setGenerating(true)
    setInfoError(null)
    try {
      const saved = await photoInfo.generate(asset.id)
      setTitle(saved.title)
      setDescription(saved.description)
    } catch (error) {
      setInfoError(photoInfoError(error))
    } finally {
      setGenerating(false)
    }
  }

  function handleCopyHex(hex: string) {
    void navigator.clipboard?.writeText(hex)
    setCopiedHex(hex)
    window.setTimeout(() => {
      setCopiedHex((current) => (current === hex ? null : current))
    }, 1200)
  }

  function handleTagSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = tagDraft.trim()
    if (trimmed) {
      onAddTag(asset.id, trimmed)
    }
    setTagDraft('')
    setAddingTag(false)
  }

  const hasCamera = Boolean(asset.exif.camera || asset.exif.lens)
  const hasExposure = Boolean(
    asset.exif.focalLength ||
      asset.exif.aperture ||
      asset.exif.shutter ||
      asset.exif.iso ||
      asset.exif.dateTaken ||
      asset.exif.gps,
  )

  return (
    <aside
      aria-label={t('properties')}
      className='flex flex-col gap-4 p-4 xl:pt-0 xl:pl-4.25'
    >
      {/* Preview & Palette */}
      <div className='flex flex-col gap-3'>
        <div className='flex h-52 items-center justify-center'>
          {/* biome-ignore lint/performance/noImgElement: in-memory object URL preview */}
          <img
            alt={asset.name}
            className='max-h-full max-w-full rounded-md'
            style={
              asset.width > 0 && asset.height > 0
                ? {
                    width: `min(100%, ${(13 * asset.width) / asset.height}rem)`,
                    aspectRatio: `${asset.width} / ${asset.height}`,
                  }
                : undefined
            }
            src={asset.thumbUrl}
          />
        </div>

        {asset.palette.length > 0 ? (
          <fieldset
            aria-label={t('palette')}
            className='flex items-center justify-center gap-1.5 border-0 p-0'
          >
            {asset.palette.map((hex) => (
              <button
                aria-label={hex}
                className='border-border/70 relative flex size-5 cursor-pointer items-center justify-center rounded-full border transition-transform hover:scale-110'
                key={hex}
                onClick={() => handleCopyHex(hex)}
                style={{ backgroundColor: hex }}
                title={hex}
                type='button'
              >
                {copiedHex === hex ? (
                  <Check className='size-3 text-white drop-shadow' />
                ) : null}
              </button>
            ))}
          </fieldset>
        ) : null}

        <InspectorSection title={t('title')}>
          <input
            className='placeholder:text-muted-foreground/70 border-border/70 focus-visible:border-foreground/30 w-full rounded-md border bg-transparent px-2 py-1.5 text-sm font-medium outline-none'
            maxLength={80}
            onBlur={() => {
              void saveInfo(title, description)
            }}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('title-placeholder')}
            value={title}
          />
        </InspectorSection>
        <InspectorSection title={t('description')}>
          <textarea
            className='placeholder:text-muted-foreground/70 border-border/70 focus-visible:border-foreground/30 w-full resize-none rounded-md border bg-transparent px-2 py-1.5 text-xs leading-relaxed outline-none'
            maxLength={2000}
            onBlur={() => {
              void saveInfo(title, description)
            }}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={t('description-placeholder')}
            rows={3}
            value={description}
          />
        </InspectorSection>
        {stored ? (
          <Button
            className={cn('w-full cursor-pointer', frostedPill, frostedHover)}
            disabled={generating}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              void generateInfo()
            }}
            size='sm'
            type='button'
            variant='ghost'
          >
            <Sparkles data-icon='inline-start' />
            {generating ? t('generating') : t('generate')}
          </Button>
        ) : null}
        {infoError ? (
          <p className='text-destructive text-xs'>{t(infoError)}</p>
        ) : null}
        <div className='flex flex-col gap-0.5'>
          <p
            className='text-muted-foreground truncate text-xs'
            title={asset.name}
          >
            {asset.name}
          </p>
          <p className='text-muted-foreground text-xs tabular-nums'>
            {formatDimensions(asset.width, asset.height)} ·{' '}
            {formatFileSize(asset.size)}
          </p>
        </div>
      </div>

      <Separator />

      {/* Metadata & EXIF Details */}
      <div className='flex shrink-0 flex-col gap-4'>
        <InspectorSection title={t('properties')}>
          <div className='flex flex-col gap-2'>
            <div className='flex items-center justify-between text-xs'>
              <span className='text-muted-foreground'>{t('rating')}</span>
              <div className='flex items-center gap-0.5'>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    aria-label={t('rate-photo', { count: star })}
                    title={t('rate-photo', { count: star })}
                    className='text-muted-foreground hover:text-foreground cursor-pointer p-0.5 transition-colors'
                    key={star}
                    onClick={() => onSetRating(asset.id, star)}
                    type='button'
                  >
                    <Star
                      className={cn(
                        'size-3.5',
                        star <= asset.rating &&
                          'fill-foreground text-foreground',
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className='flex items-center justify-between text-xs'>
              <span className='text-muted-foreground'>{t('flag')}</span>
              <div className='flex items-center gap-1'>
                <Button
                  className={cn(
                    'cursor-pointer',
                    asset.flag !== 'pick' && cn(frostedPill, frostedHover),
                  )}
                  onClick={() => onSetFlag(asset.id, 'pick')}
                  size='xs'
                  type='button'
                  variant={asset.flag === 'pick' ? 'default' : 'ghost'}
                >
                  <Heart data-icon='inline-start' />
                  {t('pick')}
                </Button>
                <Button
                  className={cn(
                    'cursor-pointer',
                    asset.flag !== 'reject' && cn(frostedPill, frostedHover),
                  )}
                  onClick={() => onSetFlag(asset.id, 'reject')}
                  size='xs'
                  type='button'
                  variant={asset.flag === 'reject' ? 'destructive' : 'ghost'}
                >
                  <X data-icon='inline-start' />
                  {t('reject')}
                </Button>
              </div>
            </div>

            <InspectorRow
              label={t('dimensions')}
              value={formatDimensions(asset.width, asset.height)}
            />
            <InspectorRow
              label={t('size')}
              value={formatFileSize(asset.size)}
            />
            <InspectorRow label={t('type')} value={asset.fileType} />
          </div>
        </InspectorSection>

        <Separator />

        <InspectorSection title={t('tags')}>
          <div className='flex flex-wrap items-center gap-1.5'>
            {asset.tags.length === 0 && !addingTag ? (
              <span className='text-muted-foreground text-xs'>
                {t('no-tags')}
              </span>
            ) : null}
            {asset.tags.map((tag) => (
              <Badge key={tag} variant='secondary'>
                {tag}
                <button
                  aria-label={`${t('remove-tag')} ${tag}`}
                  title={`${t('remove-tag')} ${tag}`}
                  className='hover:text-foreground ml-1 cursor-pointer'
                  onClick={() => onRemoveTag(asset.id, tag)}
                  type='button'
                >
                  <X className='size-3' />
                </button>
              </Badge>
            ))}
            {addingTag ? (
              <form
                className='flex items-center gap-1'
                onSubmit={handleTagSubmit}
              >
                <Input
                  autoFocus
                  className='h-6 w-28 px-2 text-xs'
                  onBlur={() => {
                    if (!tagDraft.trim()) setAddingTag(false)
                  }}
                  onChange={(event) => setTagDraft(event.target.value)}
                  placeholder={t('tag-placeholder')}
                  value={tagDraft}
                />
              </form>
            ) : (
              <Button
                className={cn('cursor-pointer', frostedPill, frostedHover)}
                onClick={() => setAddingTag(true)}
                size='xs'
                type='button'
                variant='ghost'
              >
                <Plus data-icon='inline-start' />
                {t('add-tag')}
              </Button>
            )}
          </div>
        </InspectorSection>

        <Separator />

        <InspectorSection title={t('source')}>
          <div className='flex flex-col gap-2'>
            {asset.folder ? (
              <InspectorRow label={t('folder')} value={asset.folder} />
            ) : null}
            <InspectorRow label={t('file')} value={asset.relativePath} />
            {asset.exif.software ? (
              <InspectorRow
                label={t('edited-by')}
                value={asset.exif.software}
              />
            ) : null}
            <InspectorRow
              label={t('modified')}
              value={format.dateTime(new Date(asset.lastModified), {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            />
          </div>
        </InspectorSection>

        <Separator />

        <InspectorSection title={t('camera-section')}>
          <div className='flex flex-col gap-2'>
            <InspectorRow label={t('camera')} value={asset.exif.camera} />
            <InspectorRow label={t('lens')} value={asset.exif.lens} />
            {!hasCamera ? (
              <p className='text-muted-foreground/75 text-[11px]'>
                {t('no-exif')}
              </p>
            ) : null}
          </div>
        </InspectorSection>

        <Separator />

        <InspectorSection title={t('exposure')}>
          <div className='flex flex-col gap-2'>
            <InspectorRow
              label={t('focal-length')}
              value={asset.exif.focalLength}
            />
            <InspectorRow label={t('aperture')} value={asset.exif.aperture} />
            <InspectorRow label={t('shutter')} value={asset.exif.shutter} />
            <InspectorRow label={t('iso')} value={asset.exif.iso} />
            {asset.exif.dateTaken ? (
              <InspectorRow
                label={t('date-taken')}
                value={asset.exif.dateTaken}
              />
            ) : null}
            {asset.exif.gps ? (
              <InspectorRow label={t('gps')} value={asset.exif.gps} />
            ) : null}
            {!hasExposure ? (
              <p className='text-muted-foreground/75 text-[11px]'>
                {t('no-exif')}
              </p>
            ) : null}
          </div>
        </InspectorSection>
      </div>
    </aside>
  )
}
