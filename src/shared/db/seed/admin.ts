import { randomUUID } from 'node:crypto'
import { hashPassword } from 'better-auth/crypto'
import { eq } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { SUPER_ADMIN_ROLE } from '@/shared/auth/roles'
import * as schema from '../schema'

export const DEFAULT_ADMIN = {
  email: 'admin@camlife.app',
  password: 'camlife',
  name: 'Camlife Admin',
} as const

export async function seedSuperAdmin(db: PostgresJsDatabase<typeof schema>) {
  const email = DEFAULT_ADMIN.email
  const [existing] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.email, email))
    .limit(1)

  if (existing) {
    console.info(`Default admin already exists: ${email}`)
    return 'existing' as const
  }

  const userId = randomUUID()
  const hashedPassword = await hashPassword(DEFAULT_ADMIN.password)
  await db.transaction(async (tx) => {
    await tx.insert(schema.user).values({
      id: userId,
      name: DEFAULT_ADMIN.name,
      email,
      emailVerified: true,
      role: SUPER_ADMIN_ROLE,
    })
    await tx.insert(schema.account).values({
      id: randomUUID(),
      accountId: userId,
      providerId: 'credential',
      userId,
      password: hashedPassword,
    })
  })
  console.info(`Created default admin: ${email}`)
  return 'created' as const
}
