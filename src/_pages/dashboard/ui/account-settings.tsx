'use client'

import { useSearchParams } from 'next/navigation'
import { useFormatter, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import {
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
  useRef,
  useState,
} from 'react'
import { useLanguageToggle } from '@/features/language'
import {
  requestEmailChange,
  updatePassword,
} from '@/shared/auth/change-password'
import {
  prepareAvatarUpload,
  saveAvatar,
  updateCamlifeId,
  updateDisplayName,
} from '@/shared/auth/profile'
import type { SocialProviderName } from '@/shared/auth/providers'
import {
  connectSocialAccount,
  disconnectSocialAccount,
} from '@/shared/auth/social-account-actions'
import { routing } from '@/shared/i18n'
import { useRouter } from '@/shared/i18n/navigation'
import { uploadFileToSignedUrl } from '@/shared/storage/upload'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'
import { SidebarTrigger } from '@/shared/ui/sidebar'
import { PasswordProgress } from '@/widgets/auth-shell'
import { SettingsTabs } from './settings-tabs'

const THEME_OPTIONS = ['light', 'dark', 'system'] as const

export function AccountSettings({
  createdAt,
  email,
  image,
  name,
  camlifeId,
  socialAccounts,
  canDisconnectSocialAccounts,
  socialProviders,
  enabledSocialProviders,
}: {
  createdAt: Date
  email: string
  image?: string | null
  name: string
  camlifeId: string
  socialAccounts: { id: string; provider: SocialProviderName }[]
  canDisconnectSocialAccounts: boolean
  socialProviders: SocialProviderName[]
  enabledSocialProviders: SocialProviderName[]
}) {
  const t = useTranslations('dashboard.settings-page')
  const [tab, setTab] = useState<'general' | 'appearance'>('general')

  return (
    <div className='h-full min-h-0 flex-1 overflow-y-auto px-5 py-8 sm:px-8 lg:px-12 lg:py-10'>
      <div className='mx-auto flex w-full max-w-5xl flex-col gap-8'>
        <div className='flex items-start gap-2'>
          <SidebarTrigger className='mt-0.5 -ml-1 md:hidden' />
          <div className='flex flex-col gap-1'>
            <h2 className='text-3xl font-semibold tracking-tight'>
              {t('title')}
            </h2>
            <p className='text-muted-foreground text-base'>
              {t('description')}
            </p>
          </div>
        </div>

        <SettingsTabs
          onChange={(next) => setTab(next as 'general' | 'appearance')}
          tabs={[
            { value: 'general', label: t('tab-general') },
            { value: 'appearance', label: t('tab-appearance') },
          ]}
          value={tab}
        />

        {tab === 'general' ? (
          <>
            <section className='flex flex-col gap-4'>
              <h3 className='text-lg font-medium'>{t('profile')}</h3>
              <div className='bg-muted/40 overflow-hidden rounded-2xl'>
                <NameRow name={name} />
                <EmailRow currentEmail={email} />
                <AvatarRow image={image} name={name} />
                <AccountDetails createdAt={createdAt} camlifeId={camlifeId} />
                <PasswordRow />
              </div>
            </section>
            <ConnectedAccounts
              accounts={socialAccounts}
              canDisconnect={canDisconnectSocialAccounts}
              enabledProviders={enabledSocialProviders}
              providers={socialProviders}
            />
          </>
        ) : (
          <AppearanceSection />
        )}
      </div>
    </div>
  )
}

function ConnectedAccounts({
  accounts,
  canDisconnect,
  enabledProviders,
  providers,
}: {
  accounts: { id: string; provider: SocialProviderName }[]
  canDisconnect: boolean
  enabledProviders: SocialProviderName[]
  providers: SocialProviderName[]
}) {
  const t = useTranslations('dashboard.settings-page')
  const searchParams = useSearchParams()
  const [connected, setConnected] = useState(accounts)
  const [canDisconnectCurrent, setCanDisconnectCurrent] =
    useState(canDisconnect)
  const [pendingProvider, setPendingProvider] =
    useState<SocialProviderName | null>(null)
  const [error, setError] = useState<string>()
  const linkError = searchParams.get('account-link') === 'error'

  async function connect(provider: SocialProviderName) {
    setPendingProvider(provider)
    setError(undefined)
    try {
      const result = await connectSocialAccount(provider)
      if ('url' in result && result.url) {
        window.location.assign(result.url)
        return
      }
      setError(
        t(
          result.error === 'unavailable'
            ? 'provider-unavailable'
            : 'connect-error',
        ),
      )
    } catch {
      setError(t('connect-error'))
    } finally {
      setPendingProvider(null)
    }
  }

  async function disconnect(account: {
    id: string
    provider: SocialProviderName
  }) {
    setPendingProvider(account.provider)
    setError(undefined)
    try {
      const result = await disconnectSocialAccount(account.id)
      if (!result.ok) {
        setError(
          t(
            result.error === 'last-account'
              ? 'disconnect-last-account'
              : 'disconnect-error',
          ),
        )
        return
      }
      setConnected((current) =>
        current.filter((item) => item.id !== account.id),
      )
      setCanDisconnectCurrent(result.canDisconnect)
    } catch {
      setError(t('disconnect-error'))
    } finally {
      setPendingProvider(null)
    }
  }

  if (!providers.length) return null

  return (
    <section className='flex flex-col gap-4'>
      <div className='flex flex-col gap-1'>
        <h3 className='text-lg font-medium'>{t('sign-in-methods')}</h3>
        <p className='text-muted-foreground text-sm'>
          {t('sign-in-methods-description')}
        </p>
      </div>
      <div className='bg-muted/40 overflow-hidden rounded-2xl'>
        {providers.map((provider) => {
          const account = connected.find((item) => item.provider === provider)
          const pending = pendingProvider === provider
          const enabled = enabledProviders.includes(provider)
          return (
            <SettingRow
              action={
                account ? (
                  <Button
                    disabled={pendingProvider !== null || !canDisconnectCurrent}
                    onClick={() => void disconnect(account)}
                    size='sm'
                    type='button'
                    variant='outline'
                  >
                    {pending ? t('connection-pending') : t('disconnect')}
                  </Button>
                ) : (
                  <Button
                    disabled={pending || pendingProvider !== null || !enabled}
                    onClick={() => void connect(provider)}
                    size='sm'
                    type='button'
                    variant='outline'
                  >
                    {pending ? t('connection-pending') : t('connect')}
                  </Button>
                )
              }
              hint={
                !account && !enabled
                  ? t('provider-unavailable')
                  : account && !canDisconnectCurrent
                    ? t('disconnect-last-account')
                    : undefined
              }
              key={provider}
              label={t(`provider-${provider}`)}
              value={account ? t('connected') : undefined}
            />
          )
        })}
        {linkError || error ? (
          <p className='text-destructive px-6 py-3 text-sm' role='alert'>
            {error ?? t('connect-error')}
          </p>
        ) : null}
      </div>
    </section>
  )
}

function AvatarRow({ image, name }: { image?: string | null; name: string }) {
  const t = useTranslations('dashboard.settings-page')
  const [currentImage, setCurrentImage] = useState(image ?? undefined)
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError(undefined)
    setPending(true)
    try {
      const prepared = await prepareAvatarUpload(file.name, file.type)
      if (!prepared.upload) {
        setError(
          t(prepared.error === 'invalid' ? 'avatar-invalid' : 'avatar-error'),
        )
        return
      }
      await uploadFileToSignedUrl(file, prepared.upload.signedUrl)
      const saved = await saveAvatar(
        prepared.upload.key,
        prepared.upload.publicUrl,
      )
      if (!saved.ok) {
        setError(
          t(saved.error === 'invalid' ? 'avatar-invalid' : 'avatar-error'),
        )
        return
      }
      setCurrentImage(prepared.upload.publicUrl)
    } catch {
      setError(t('avatar-error'))
    } finally {
      setPending(false)
    }
  }

  return (
    <SettingRow
      action={
        <div className='flex items-center gap-4'>
          <input
            accept='image/jpeg,image/png,image/webp,image/avif'
            className='hidden'
            onChange={onFileChange}
            ref={inputRef}
            type='file'
          />
          <Avatar className='size-10'>
            {currentImage ? (
              <AvatarImage alt={name} src={currentImage} />
            ) : null}
            <AvatarFallback>{name.slice(0, 1).toUpperCase()}</AvatarFallback>
          </Avatar>
          <Button
            aria-label={t('avatar-change')}
            className='h-9 rounded-full px-4'
            disabled={pending}
            onClick={() => inputRef.current?.click()}
            type='button'
            variant='outline'
          >
            {pending ? t('avatar-uploading') : t('edit')}
          </Button>
        </div>
      }
      label={t('avatar')}
    >
      {error ? <p className='text-destructive text-sm'>{error}</p> : null}
    </SettingRow>
  )
}

function NameRow({ name }: { name: string }) {
  const t = useTranslations('dashboard.settings-page')
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(name)
  const [currentName, setCurrentName] = useState(name)
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(undefined)
    setPending(true)
    try {
      const result = await updateDisplayName(value)
      if (!result.ok) {
        setError(t(result.error === 'invalid' ? 'name-invalid' : 'name-error'))
        return
      }
      setCurrentName(value.trim())
      setValue(value.trim())
      setOpen(false)
      router.refresh()
    } catch {
      setError(t('name-error'))
    } finally {
      setPending(false)
    }
  }

  return (
    <SettingRow
      action={
        <Button
          aria-label={t('edit-name')}
          className='h-9 rounded-full px-4'
          onClick={() => {
            setValue(currentName)
            setError(undefined)
            setOpen((previous) => !previous)
          }}
          type='button'
          variant='outline'
        >
          {t('edit')}
        </Button>
      }
      label={t('name')}
      value={currentName}
    >
      {open ? (
        <form className='flex max-w-sm flex-col gap-2' onSubmit={onSubmit}>
          <div className='flex gap-2'>
            <Input
              autoComplete='name'
              maxLength={100}
              onChange={(event) => setValue(event.target.value)}
              required
              value={value}
            />
            <Button
              className='h-9 rounded-full px-4'
              disabled={pending}
              type='submit'
            >
              {t('save')}
            </Button>
          </div>
          {error ? <p className='text-destructive text-sm'>{error}</p> : null}
        </form>
      ) : null}
    </SettingRow>
  )
}

function AccountDetails({
  createdAt,
  camlifeId,
}: {
  createdAt: Date
  camlifeId: string
}) {
  const t = useTranslations('dashboard.settings-page')
  const format = useFormatter()

  return (
    <>
      <SettingRow
        label={t('joined')}
        value={format.dateTime(createdAt, { dateStyle: 'medium' })}
      />
      <CamlifeIdRow initialId={camlifeId} />
    </>
  )
}

function CamlifeIdRow({ initialId }: { initialId: string }) {
  const t = useTranslations('dashboard.settings-page')
  const router = useRouter()
  const [currentId, setCurrentId] = useState(initialId)
  const [value, setValue] = useState(initialId)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)
  const [copied, setCopied] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(undefined)
    setPending(true)
    try {
      const result = await updateCamlifeId(value)
      if (!result.ok) {
        setError(
          t(
            result.error === 'taken'
              ? 'camlife-id-taken'
              : result.error === 'invalid'
                ? 'camlife-id-invalid'
                : 'camlife-id-error',
          ),
        )
        return
      }
      setCurrentId(result.camlifeId)
      setValue(result.camlifeId)
      setOpen(false)
      router.refresh()
    } catch {
      setError(t('camlife-id-error'))
    } finally {
      setPending(false)
    }
  }

  async function copyId() {
    await navigator.clipboard.writeText(currentId)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <SettingRow
      action={
        <div className='flex items-center gap-2'>
          <Button
            aria-label={copied ? t('copied') : t('copy-camlife-id')}
            className='h-9 rounded-full px-4'
            onClick={copyId}
            type='button'
            variant='outline'
          >
            {copied ? t('copied') : t('copy-camlife-id')}
          </Button>
          <Button
            aria-label={t('edit-camlife-id')}
            className='h-9 rounded-full px-4'
            onClick={() => {
              setValue(currentId)
              setError(undefined)
              setOpen((previous) => !previous)
            }}
            type='button'
            variant='outline'
          >
            {t('edit')}
          </Button>
        </div>
      }
      label={t('camlife-id')}
      value={currentId}
    >
      {open ? (
        <form className='flex max-w-sm flex-col gap-2' onSubmit={onSubmit}>
          <div className='flex gap-2'>
            <Input
              aria-label={t('camlife-id')}
              autoComplete='off'
              maxLength={32}
              onChange={(event) => setValue(event.target.value)}
              required
              value={value}
            />
            <Button
              className='h-9 rounded-full px-4'
              disabled={pending}
              type='submit'
            >
              {t('save')}
            </Button>
          </div>
          <p className='text-muted-foreground text-xs'>
            {t('camlife-id-hint')}
          </p>
          {error ? <p className='text-destructive text-sm'>{error}</p> : null}
        </form>
      ) : null}
    </SettingRow>
  )
}

function SettingRow({
  label,
  hint,
  value,
  action,
  children,
}: {
  label: string
  hint?: string
  value?: string
  action?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className='hover:bg-muted/60 border-b px-6 py-4 transition-colors last:border-b-0'>
      <div className='flex items-center justify-between gap-4'>
        <div className='min-w-0'>
          <p className='text-sm'>{label}</p>
          {hint ? (
            <p className='text-muted-foreground text-xs'>{hint}</p>
          ) : null}
        </div>
        <div className='flex shrink-0 items-center gap-3'>
          {value ? (
            <span className='text-muted-foreground max-w-56 truncate text-sm'>
              {value}
            </span>
          ) : null}
          {action}
        </div>
      </div>
      {children ? <div className='mt-3'>{children}</div> : null}
    </div>
  )
}

function EmailRow({ currentEmail }: { currentEmail: string }) {
  const t = useTranslations('dashboard.settings-page')
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()
  const [sentTo, setSentTo] = useState<string>()
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(undefined)
    setSentTo(undefined)
    setPending(true)
    try {
      const result = await requestEmailChange(email)
      if (!result.ok) {
        setError(
          t(
            result.error === 'same'
              ? 'email-same'
              : result.error === 'invalid'
                ? 'email-invalid'
                : 'email-error',
          ),
        )
        return
      }
      setSentTo(email.trim().toLowerCase())
      setEmail('')
    } catch {
      setError(t('email-error'))
    } finally {
      setPending(false)
    }
  }

  return (
    <SettingRow
      action={
        <Button
          onClick={() => setOpen((value) => !value)}
          className='h-9 rounded-full px-4'
          type='button'
          variant='outline'
        >
          {t('change')}
        </Button>
      }
      label={t('current-email')}
      value={currentEmail}
    >
      {open ? (
        <form className='flex flex-col gap-3' onSubmit={onSubmit}>
          <Input
            autoComplete='email'
            onChange={(event) => setEmail(event.target.value)}
            placeholder={currentEmail}
            required
            type='email'
            value={email}
          />
          {error ? <p className='text-destructive text-sm'>{error}</p> : null}
          {sentTo ? (
            <p className='text-sm'>{t('email-sent', { email: sentTo })}</p>
          ) : null}
          <Button
            className='h-9 self-start rounded-full px-4'
            disabled={pending}
            type='submit'
          >
            {t('email-submit')}
          </Button>
        </form>
      ) : null}
    </SettingRow>
  )
}

function PasswordRow() {
  const t = useTranslations('dashboard.settings-page')
  const tAuth = useTranslations('auth')
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState<string>()
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(undefined)
    setDone(false)
    setPending(true)
    try {
      const result = await updatePassword({ currentPassword, newPassword })
      if (!result.ok) {
        setError(
          tAuth(
            result.error === 'same'
              ? 'change-password-same'
              : result.error === 'invalid'
                ? 'change-password-invalid'
                : 'change-password-error',
          ),
        )
        return
      }
      setCurrentPassword('')
      setNewPassword('')
      setDone(true)
      router.refresh()
    } catch {
      setError(tAuth('change-password-error'))
    } finally {
      setPending(false)
    }
  }

  return (
    <SettingRow
      action={
        <Button
          onClick={() => setOpen((value) => !value)}
          className='h-9 rounded-full px-4'
          type='button'
          variant='outline'
        >
          {t('change')}
        </Button>
      }
      hint={t('password-hint')}
      label={tAuth('password')}
    >
      {open ? (
        <form className='flex max-w-sm flex-col gap-3' onSubmit={onSubmit}>
          <Input
            autoComplete='current-password'
            onChange={(event) => setCurrentPassword(event.target.value)}
            placeholder={tAuth('current-password')}
            required
            type='password'
            value={currentPassword}
          />
          <Input
            autoComplete='new-password'
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder={t('new-password')}
            required
            type='password'
            value={newPassword}
          />
          <PasswordProgress password={newPassword} />
          {error ? <p className='text-destructive text-sm'>{error}</p> : null}
          {done ? <p className='text-sm'>{t('password-done')}</p> : null}
          <Button
            className='h-9 self-start rounded-full px-4'
            disabled={pending}
            type='submit'
          >
            {t('password-submit')}
          </Button>
        </form>
      ) : null}
    </SettingRow>
  )
}

function AppearanceSection() {
  const t = useTranslations('dashboard.settings-page')
  const tTheme = useTranslations('theme')
  const tLanguage = useTranslations('language')
  const { theme, setTheme } = useTheme()
  const { locale, onSelectChange } = useLanguageToggle()
  const themeItems = THEME_OPTIONS.map((option) => ({
    label: tTheme(option),
    value: option,
  }))
  const languageItems = routing.locales.map((item) => ({
    label: tLanguage(item),
    value: item,
  }))

  return (
    <section className='flex flex-col gap-4'>
      <h3 className='text-lg font-medium'>{t('appearance')}</h3>
      <div className='bg-muted/40 overflow-hidden rounded-2xl'>
        <SettingRow
          action={
            <Select
              items={themeItems}
              onValueChange={(next) => {
                if (next) setTheme(next)
              }}
              value={theme ?? 'system'}
            >
              <SelectTrigger className='h-9' size='default'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent align='end'>
                <SelectGroup>
                  {themeItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          }
          label={tTheme('theme')}
        />
        <SettingRow
          action={
            <Select
              items={languageItems}
              onValueChange={(next) => {
                if (!next) return
                onSelectChange(next)
              }}
              value={locale}
            >
              <SelectTrigger className='h-9' size='default'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent align='end'>
                <SelectGroup>
                  {languageItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          }
          label={tLanguage('language')}
        />
      </div>
    </section>
  )
}
