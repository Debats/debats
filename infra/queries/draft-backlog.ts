import { Effect } from 'effect'
import { DraftBacklog, StatusCount } from '../../domain/read-models/activity-pulse'
import { DatabaseError } from '../../domain/repositories/errors'
import { SITE_TIMEZONE } from '../../domain/value-objects/day'
import { Prisma } from '../../prisma/generated/client'
import { databaseError } from '../database/database-error'
import { getPrismaClient } from '../prisma/client'

/** How many subjects the backlog names */
const SUBJECTS_SHOWN = 3

/** How many drafts wait for a review */
export const countWaitingDrafts = (): Effect.Effect<number, DatabaseError> =>
  Effect.tryPromise({
    try: () => getPrismaClient().draft_statements.count({ where: { status: 'pending' } }),
    catch: (error) => databaseError('Failed to count the drafts that wait', error),
  })

/** What waits for a review: how many drafts, since when, and on which subjects the most */
export function loadDraftBacklog(): Effect.Effect<DraftBacklog, DatabaseError> {
  return Effect.tryPromise({
    try: async () => {
      const drafts = getPrismaClient().draft_statements
      const waiting = { status: 'pending' }
      const [stats, subjects] = await Promise.all([
        drafts.aggregate({ where: waiting, _count: true, _min: { created_at: true } }),
        drafts.groupBy({
          by: ['subject_title'],
          where: waiting,
          _count: true,
          orderBy: [{ _count: { subject_title: 'desc' } }, { subject_title: 'asc' }],
          take: SUBJECTS_SHOWN,
        }),
      ])
      return {
        waiting: stats._count,
        oldestSince: stats._min.created_at,
        subjects: subjects.map((group) => ({ title: group.subject_title, count: group._count })),
      }
    },
    catch: (error) => databaseError('Failed to load the drafts that wait', error),
  })
}

/** The drafts proposed since a day of the site (all of them without), by their status today */
export const countDraftsProposed = (
  from: string | null,
): Effect.Effect<StatusCount[], DatabaseError> =>
  Effect.tryPromise({
    try: () =>
      getPrismaClient().$queryRaw<StatusCount[]>(Prisma.sql`
        SELECT status, count(*)::int AS count
        FROM draft_statements
        ${
          from
            ? Prisma.sql`WHERE created_at >= (${from}::date)::timestamp AT TIME ZONE ${SITE_TIMEZONE}`
            : Prisma.empty
        }
        GROUP BY status`),
    catch: (error) => databaseError('Failed to count the drafts proposed', error),
  })

/** How many chantiers are not closed */
export const countOpenChantiers = (): Effect.Effect<number, DatabaseError> =>
  Effect.tryPromise({
    try: () => getPrismaClient().chantiers.count({ where: { status: { not: 'closed' } } }),
    catch: (error) => databaseError('Failed to count the open chantiers', error),
  })
