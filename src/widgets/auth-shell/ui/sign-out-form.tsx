'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { signOut } from '@/shared/auth'
import { useRouter } from '@/shared/i18n/navigation'
import { Button } from '@/shared/ui/button'
import { FormAlert } from '@/shared/ui/form-alert'
import { Spinner } from '@/shared/ui/spinner'
import { AuthFormCard } from './auth-form-card'

export function SignOutForm({ onDone }: { onDone: () => void }) {
  const t = useTranslations('auth')
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    if (pending) return
    setPending(true)
    setError(null)
    const { error: signOutError } = await signOut()
    setPending(false)
    if (signOutError) {
      setError(t('sign-out-error'))
      return
    }
    onDone()
    router.refresh()
  }

  return (
    <AuthFormCard
      title={t('sign-out-title')}
      description={t('sign-out-description')}
    >
      <div className='flex flex-col gap-4 px-6 pt-6 pb-8'>
        {error ? <FormAlert message={error} /> : null}
        <Button
          className='h-9 w-full cursor-pointer rounded-lg text-sm font-medium'
          disabled={pending}
          onClick={submit}
          type='button'
        >
          {pending ? <Spinner /> : t('sign-out')}
        </Button>
      </div>
    </AuthFormCard>
  )
}
