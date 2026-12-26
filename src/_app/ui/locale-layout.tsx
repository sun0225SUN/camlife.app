import { Abril_Fatface, Geist, Lora, Noto_Serif_SC } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale } from 'next-intl/server'
import type { ReactNode } from 'react'
import { CommandMenu } from '@/features/command-menu'
import { cn } from '@/shared/lib/cn'
import { UmamiAnalytics } from '../analytics/umami'
import { NoiseBg } from '../background/noise-bg'
import { ThemeProvider } from '../providers/theme-provider'
import { TRPCReactProvider } from '../trpc/client'
import '../styles/globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' })
const fontLogo = Abril_Fatface({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-logo',
  display: 'swap',
  adjustFontFallback: false,
})
const fontTabsEN = Lora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-tabs-en',
  display: 'swap',
  adjustFontFallback: false,
})
const fontTabsZH = Noto_Serif_SC({
  subsets: ['latin'],
  weight: ['200', '300', '400', '500', '600', '700', '900'],
  variable: '--font-tabs-zh',
  display: 'swap',
  adjustFontFallback: false,
})

export async function LocaleLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale()

  return (
    <html
      lang={locale}
      className={cn(
        'h-full antialiased',
        'font-sans',
        geist.variable,
        fontLogo.variable,
        fontTabsEN.variable,
        fontTabsZH.variable,
      )}
      suppressHydrationWarning
    >
      <body className='flex min-h-full flex-col'>
        <TRPCReactProvider>
          <NextIntlClientProvider>
            <ThemeProvider>
              <NoiseBg />
              {children}
              <CommandMenu />
            </ThemeProvider>
          </NextIntlClientProvider>
        </TRPCReactProvider>
        <UmamiAnalytics />
      </body>
    </html>
  )
}
