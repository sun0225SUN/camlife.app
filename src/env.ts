import { createEnv } from '@t3-oss/env-nextjs'
import { z } from 'zod'

const postgresUrl = z.url().refine(
  (value) => {
    const protocol = new URL(value).protocol
    return protocol === 'postgres:' || protocol === 'postgresql:'
  },
  { message: 'DATABASE_URL must use the postgres or postgresql protocol' },
)

export const env = createEnv({
  server: {
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    DATABASE_URL: postgresUrl,
    RESEND_API_KEY: z.string().trim().min(1).optional(),
    RESEND_EMAIL_DOMAIN: z.hostname().optional(),
    GITHUB_CLIENT_ID: z.string().trim().min(1).optional(),
    GITHUB_CLIENT_SECRET: z.string().trim().min(1).optional(),
    GOOGLE_CLIENT_ID: z.string().trim().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().trim().min(1).optional(),
    CLOUDFLARE_R2_ENDPOINT: z.url().optional(),
    CLOUDFLARE_R2_BUCKET: z.string().trim().min(1).optional(),
    CLOUDFLARE_R2_REGION: z.string().trim().min(1).default('auto'),
    CLOUDFLARE_R2_ACCESS_KEY_ID: z.string().trim().min(1).optional(),
    CLOUDFLARE_R2_SECRET_ACCESS_KEY: z.string().trim().min(1).optional(),
    CLOUDFLARE_R2_PREFIX: z.string().trim().min(1).optional(),
    CLOUDFLARE_R2_PUBLIC_URL: z.url().optional(),
    DEEPSEEK_API_KEY: z.string().trim().min(1).optional(),
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
  },
  client: {
    NEXT_PUBLIC_CAMERA_MODEL_URL: z.httpUrl().optional(),
    NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN: z.string().trim().min(1).optional(),
    NEXT_PUBLIC_UMAMI_URL: z.string().trim().min(1).optional(),
    NEXT_PUBLIC_UMAMI_WEBSITE_ID: z.string().trim().min(1).optional(),
  },
  runtimeEnv: {
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    DATABASE_URL: process.env.DATABASE_URL,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    RESEND_EMAIL_DOMAIN: process.env.RESEND_EMAIL_DOMAIN,
    GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    CLOUDFLARE_R2_ENDPOINT: process.env.CLOUDFLARE_R2_ENDPOINT,
    CLOUDFLARE_R2_BUCKET: process.env.CLOUDFLARE_R2_BUCKET,
    CLOUDFLARE_R2_REGION: process.env.CLOUDFLARE_R2_REGION,
    CLOUDFLARE_R2_ACCESS_KEY_ID: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID,
    CLOUDFLARE_R2_SECRET_ACCESS_KEY:
      process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY,
    CLOUDFLARE_R2_PREFIX: process.env.CLOUDFLARE_R2_PREFIX,
    CLOUDFLARE_R2_PUBLIC_URL: process.env.CLOUDFLARE_R2_PUBLIC_URL,
    DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_CAMERA_MODEL_URL: process.env.NEXT_PUBLIC_CAMERA_MODEL_URL,
    NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN:
      process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN,
    NEXT_PUBLIC_UMAMI_URL: process.env.NEXT_PUBLIC_UMAMI_URL,
    NEXT_PUBLIC_UMAMI_WEBSITE_ID: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
  },
  emptyStringAsUndefined: true,
})
