import { Effect } from 'effect'
import { Account, WaitingInvitation } from '../../domain/read-models/contributor-roster'
import { DatabaseError } from '../../domain/repositories/errors'
import { databaseError } from '../database/database-error'
import { getPrismaClient } from '../prisma/client'

/** What an account is called when authentication holds neither a name nor an address for it */
const NAMELESS = 'Compte sans nom'

const written = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null

const nameIn = (metadata: unknown): string | null =>
  typeof metadata === 'object' && metadata !== null
    ? written((metadata as Record<string, unknown>).name)
    : null

/**
 * Every account of the site, for the admin space only: an account is read
 * under its full name, or under its address when it gave none — which the
 * public pages never show (`contributor_display_names` gives « Prénom N. »).
 */
export function loadAccounts(): Effect.Effect<Account[], DatabaseError> {
  return Effect.tryPromise({
    try: async () => {
      const prisma = getPrismaClient()
      const contributors = await prisma.contributors.findMany({
        select: { id: true, reputation: true, created_at: true },
      })
      const users = await prisma.users.findMany({
        where: { id: { in: contributors.map(({ id }) => id) } },
        select: { id: true, email: true, raw_user_meta_data: true },
      })
      const names = new Map(
        users.map((user) => [user.id, nameIn(user.raw_user_meta_data) ?? written(user.email)]),
      )

      return contributors.map((contributor) => ({
        id: contributor.id,
        name: names.get(contributor.id) ?? NAMELESS,
        reputation: contributor.reputation ?? 0,
        joinedAt: contributor.created_at ?? new Date(0),
      }))
    },
    catch: (error) => databaseError('Failed to load the accounts of the site', error),
  })
}

/** The invitations nobody answered yet */
export function loadWaitingInvitations(): Effect.Effect<WaitingInvitation[], DatabaseError> {
  return Effect.tryPromise({
    try: async () => {
      const rows = await getPrismaClient().invitations.findMany({
        where: { status: 'pending' },
        select: {
          id: true,
          inviter_id: true,
          invitee_name: true,
          created_at: true,
          sent_at: true,
        },
      })
      return rows.map((row) => ({
        id: row.id,
        inviterId: row.inviter_id,
        inviteeName: row.invitee_name,
        status: 'pending' as const,
        createdAt: row.created_at ?? row.sent_at,
        sentAt: row.sent_at,
      }))
    },
    catch: (error) => databaseError('Failed to load the invitations nobody answered', error),
  })
}
