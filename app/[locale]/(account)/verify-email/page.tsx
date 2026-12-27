import { Suspense } from 'react'
import { VerifyEmail } from '@/_pages/verify-email'
import { VerificationLoading } from '@/_pages/verify-email/ui/verification-loading'

export default function Page({
  searchParams,
}: PageProps<'/[locale]/verify-email'>) {
  return (
    <Suspense fallback={<VerificationLoading />}>
      <VerifyEmail searchParams={searchParams} />
    </Suspense>
  )
}
