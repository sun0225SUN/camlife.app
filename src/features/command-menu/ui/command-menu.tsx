'use client'

import { Command } from 'cmdk'
import { useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { startTransition, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { signOut, useSession } from '@/shared/auth'
import { usePathname, useRouter } from '@/shared/i18n/navigation'
import { commandMenuOpenEvent } from '../model/events'
import './command-menu.css'

const guestPages = [
  { href: '/sign-in', label: 'signIn', icon: '🔑' },
  { href: '/sign-up', label: 'signUp', icon: '✨' },
] as const

const dashboardPage = {
  href: '/dashboard',
  label: 'overview',
  icon: '⌂',
} as const

const dashboardPages = [
  dashboardPage,
  { href: '/dashboard/library', label: 'library', icon: '▧' },
  { href: '/dashboard/settings', label: 'settings', icon: '⚙' },
] as const

const galleryPages = [
  { href: '/', label: 'home', icon: '🏠' },
  { href: '/recent', label: 'recent', icon: '🕐' },
  { href: '/shuffle', label: 'shuffle', icon: '🔀' },
  { href: '/nearby', label: 'nearby', icon: '📍' },
  { href: '/faraway', label: 'faraway', icon: '🗺️' },
  { href: '/explore', label: 'explore', icon: '🌍' },
] as const

const pages = [...guestPages, ...dashboardPages, ...galleryPages]

export function CommandMenu() {
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const t = useTranslations('commandMenu')
  const tAuth = useTranslations('auth')
  const language = useTranslations('language')
  const { data: session, isPending } = useSession()
  const nextLocale = locale === 'zh' ? 'en' : 'zh'

  useEffect(() => {
    const openCommandMenu = () => setOpen(true)
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((current) => !current)
      }
      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener(commandMenuOpenEvent, openCommandMenu)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener(commandMenuOpenEvent, openCommandMenu)
    }
  }, [])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  const close = () => setOpen(false)

  const leaveAccount = async () => {
    const { error } = await signOut()
    if (error) return
    close()
    router.refresh()
  }

  const goTo = (href: (typeof pages)[number]['href']) => {
    router.push(href)
    close()
  }

  const toggleTheme = () => {
    const next = resolvedTheme === 'light' ? 'dark' : 'light'
    if (
      !document.startViewTransition ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setTheme(next)
      return
    }
    document.startViewTransition(() => {
      flushSync(() => setTheme(next))
    })
  }

  const switchLanguage = () => {
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale })
    })
    close()
  }

  if (!open) return null

  return (
    <div className='command-menu-layer'>
      <button
        aria-label={t('close')}
        className='command-menu-overlay cursor-pointer'
        onClick={close}
        type='button'
      />
      <div className='command-menu-content'>
        <div className='command-menu raycast'>
          <Command label={t('placeholder')}>
            <Command.Input placeholder={t('placeholder')} ref={inputRef} />
            <Command.List>
              <Command.Empty>{t('empty')}</Command.Empty>
              <Command.Group heading={t('suggestions')}>
                <Command.Item onSelect={toggleTheme}>
                  <span>🌓</span>
                  {resolvedTheme === 'dark'
                    ? t('toggleLight')
                    : t('toggleDark')}
                  <span className='raycast-meta'>{t('command')}</span>
                </Command.Item>
                <Command.Item onSelect={switchLanguage}>
                  <span>🌐</span>
                  {t('switchTo', { language: language(nextLocale) })}
                  <span className='raycast-meta'>{t('command')}</span>
                </Command.Item>
              </Command.Group>
              <Command.Separator />
              <Command.Group heading={t('account')}>
                {isPending ? null : session ? (
                  <Command.Item onSelect={leaveAccount}>
                    <span>🚪</span>
                    {tAuth('sign-out')}
                    <span className='raycast-meta'>{t('command')}</span>
                  </Command.Item>
                ) : (
                  guestPages.map((page) => (
                    <Command.Item
                      key={page.href}
                      onSelect={() => goTo(page.href)}
                    >
                      <span>{page.icon}</span>
                      {t(page.label)}
                      <span className='raycast-meta'>{t('page')}</span>
                    </Command.Item>
                  ))
                )}
              </Command.Group>
              <Command.Group heading={t('dashboard')}>
                {dashboardPages.map((page) => (
                  <Command.Item
                    key={page.href}
                    onSelect={() => goTo(page.href)}
                  >
                    <span>{page.icon}</span>
                    {t(page.label)}
                    <span className='raycast-meta'>{t('page')}</span>
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading={t('tools')}>
                <Command.Item
                  onSelect={() => {
                    window.open(
                      'https://studio.camlife.app',
                      '_blank',
                      'noopener,noreferrer',
                    )
                    close()
                  }}
                >
                  <span>↗</span>
                  {t('studio')}
                  <span className='raycast-meta'>{t('page')}</span>
                </Command.Item>
              </Command.Group>
              <Command.Group heading={t('gallery')}>
                {galleryPages.map((page) => (
                  <Command.Item
                    key={page.href}
                    onSelect={() => goTo(page.href)}
                  >
                    <span>{page.icon}</span>
                    {t(page.label)}
                    <span className='raycast-meta'>{t('page')}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
            <div className='raycast-footer'>
              <div className='raycast-footer-left'>
                <span>{t('open')}</span>
                <kbd>↵</kbd>
              </div>
              <div className='raycast-footer-right'>
                <span>{t('actions')}</span>
                <kbd>⌘</kbd>
                <kbd>K</kbd>
              </div>
            </div>
          </Command>
        </div>
      </div>
    </div>
  )
}
