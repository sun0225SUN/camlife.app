import 'server-only'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { env } from '@/env'
import * as schema from './schema'

const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>
}

// postgres.js 4 lets the server type parameters. Auth columns are
// `timestamp without time zone`, so keep v3 inference and avoid a UTC shift.
const client =
  globalForDb.postgresClient ?? postgres(env.DATABASE_URL, { infer: true })

if (env.NODE_ENV !== 'production') {
  globalForDb.postgresClient = client
}

export const db = drizzle(client, { schema })
