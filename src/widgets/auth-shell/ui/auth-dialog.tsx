'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import type { SocialProviderName } from '@/shared/auth/providers'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent } from '@/shared/ui/dialog'
import { AuthNavigationContext, type AuthView } from './auth-navigation'
import { ForgotPassword } from './forgot-password-form'
import { SignInForm } from './sign-in-form'
import { SignOutForm } from './sign-out-form'
import { SignUpForm } from './sign-up-form'

export type AuthDialogView = AuthView | 'sign-out'

const titleKeys: Record<
  AuthDialogView,
  'sign-in-title' | 'sign-up-title' | 'forgot' | 'sign-out-title'
> = {
  'sign-in': 'sign-in-title',
  'sign-up': 'sign-up-title',
  'forgot-password': 'forgot',
  'sign-out': 'sign-out-title',
}

export function AuthDialog({
  open,
  onOpenChange,
  view,
  onViewChange,
  providers,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  view: AuthDialogView
  onViewChange: (view: AuthDialogView) => void
  providers: SocialProviderName[]
}) {
  const t = useTranslations('auth')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-label={t(titleKeys[view])}
        className='overflow-hidden border-0 bg-transparent p-0 shadow-none ring-0'
        closeLabel={t('close')}
      >
        <AuthNavigationContext.Provider
          value={{
            onNavigate: onViewChange,
            onSuccess: () => onOpenChange(false),
          }}
        >
          {view === 'sign-in' && <SignInForm providers={providers} />}
          {view === 'sign-up' && <SignUpForm providers={providers} />}
          {view === 'forgot-password' && <ForgotPassword />}
          {view === 'sign-out' && (
            <SignOutForm onDone={() => onOpenChange(false)} />
          )}
        </AuthNavigationContext.Provider>
      </DialogContent>
    </Dialog>
  )
}

export function AuthDialogActions({
  providers,
  signInLabel,
  signUpLabel,
}: {
  providers: SocialProviderName[]
  signInLabel: string
  signUpLabel: string
}) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<AuthDialogView>('sign-in')

  const openView = (next: AuthDialogView) => {
    setView(next)
    setOpen(true)
  }

  return (
    <>
      <Button
        type='button'
        variant='ghost'
        className='cursor-pointer'
        onClick={() => openView('sign-in')}
      >
        {signInLabel}
      </Button>
      <Button
        type='button'
        className='cursor-pointer'
        onClick={() => openView('sign-up')}
      >
        {signUpLabel}
      </Button>
      <AuthDialog
        onOpenChange={setOpen}
        onViewChange={setView}
        open={open}
        providers={providers}
        view={view}
      />
    </>
  )
}
