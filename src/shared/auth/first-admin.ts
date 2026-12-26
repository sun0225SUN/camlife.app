import { sql } from 'drizzle-orm'
import { db } from '@/shared/db'
import { SUPER_ADMIN_ROLE } from './roles'

export async function promoteFirstVerifiedUser(userId: string) {
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext('camlife.first-super-admin'), 1)`,
    )
    await tx.execute(sql`
      update "user"
      set "role" = ${SUPER_ADMIN_ROLE}
      where "id" = ${userId}
        and not exists (
          select 1 from "user" as existing
          where existing."role" = ${SUPER_ADMIN_ROLE}
        )
    `)
  })
}
