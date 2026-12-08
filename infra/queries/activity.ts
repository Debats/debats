import { Effect } from 'effect'
import { ACT_TYPES, TypeTally } from '../../domain/read-models/activity-catalog'
import { DayCount } from '../../domain/read-models/activity-period'
import { BusySubject } from '../../domain/read-models/activity-pulse'
import {
  ActorCount,
  ActorDayCount,
  ActorLastAct,
} from '../../domain/read-models/contributor-roster'
import { DayTypeTally } from '../../domain/read-models/journal'
import { DatabaseError } from '../../domain/repositories/errors'
import { SITE_TIMEZONE } from '../../domain/value-objects/day'
import { Prisma } from '../../prisma/generated/client'
import { databaseError } from '../database/database-error'
import { getPrismaClient } from '../prisma/client'

/**
 * The activity of contribution, counted from the journal. Only the acts
 * (`domain/read-models/activity-catalog.ts`) are counted, those the journal
 * took over from the tables among them: a backfill dates each on the day it
 * was done, though it knows only the additions that were still there. Days
 * are the site's, in Paris.
 */

/** Which acts are counted */
export interface ActScope {
  /** The first day counted, `2026-11-05`; the whole journal without */
  from?: string | null
  /** The last day counted; up to now without */
  to?: string | null
  /** One contributor's acts; everyone's without */
  actorId?: string | null
  /** Everyone's acts but this contributor's, what the site wrote by itself included */
  exceptActorId?: string | null
  /** Some types of act; every act without */
  types?: readonly string[]
}

const midnightOf = (day: string) =>
  Prisma.sql`(${day}::date)::timestamp AT TIME ZONE ${SITE_TIMEZONE}`

/**
 * The midnight that closes a day: the next day's own, not twenty-four hours
 * later — a day lasts twenty-three or twenty-five hours when Paris changes time.
 */
const midnightAfter = (day: string) =>
  Prisma.sql`(${day}::date + 1)::timestamp AT TIME ZONE ${SITE_TIMEZONE}`

/** The day of the site an event falls on, as its name */
export const DAY = Prisma.sql`to_char(occurred_at AT TIME ZONE ${SITE_TIMEZONE}, 'YYYY-MM-DD')`

/** The condition that keeps the acts of a scope */
export function acts({ from, to, actorId, exceptActorId, types }: ActScope): Prisma.Sql {
  const kept = types ?? ACT_TYPES
  // No type kept keeps nothing: `IN ()` is not SQL
  if (kept.length === 0) return Prisma.sql`FALSE`
  return Prisma.sql`
    type IN (${Prisma.join(kept)})
    ${from ? Prisma.sql`AND occurred_at >= ${midnightOf(from)}` : Prisma.empty}
    ${to ? Prisma.sql`AND occurred_at < ${midnightAfter(to)}` : Prisma.empty}
    ${actorId ? Prisma.sql`AND actor_id = ${actorId}::uuid` : Prisma.empty}
    ${exceptActorId ? Prisma.sql`AND actor_id IS DISTINCT FROM ${exceptActorId}::uuid` : Prisma.empty}`
}

const read = <Row>(context: string, query: Prisma.Sql): Effect.Effect<Row[], DatabaseError> =>
  Effect.tryPromise({
    try: () => getPrismaClient().$queryRaw<Row[]>(query),
    catch: (error) => databaseError(context, error),
  })

/** How many acts of each type */
export const tallyActs = (scope: ActScope): Effect.Effect<TypeTally[], DatabaseError> =>
  read(
    'Failed to tally the acts by type',
    Prisma.sql`SELECT type, count(*)::int AS count FROM domain_events WHERE ${acts(scope)} GROUP BY type`,
  )

/** How many acts on each day something was done */
export const countActsByDay = (scope: ActScope): Effect.Effect<DayCount[], DatabaseError> =>
  read(
    'Failed to count the acts by day',
    Prisma.sql`SELECT ${DAY} AS day, count(*)::int AS count FROM domain_events WHERE ${acts(scope)} GROUP BY 1`,
  )

/** How many acts of each type on each day something was done */
export const tallyActsByDay = (scope: ActScope): Effect.Effect<DayTypeTally[], DatabaseError> =>
  read(
    'Failed to tally the acts by day and type',
    Prisma.sql`SELECT ${DAY} AS day, type, count(*)::int AS count FROM domain_events WHERE ${acts(scope)} GROUP BY 1, 2`,
  )

/** How many acts each contributor did */
export const countActsByActor = (scope: ActScope): Effect.Effect<ActorCount[], DatabaseError> =>
  read(
    'Failed to count the acts by contributor',
    Prisma.sql`SELECT actor_id AS "actorId", count(*)::int AS count FROM domain_events WHERE ${acts(scope)} GROUP BY 1`,
  )

/** How many acts each contributor did on each day she did something */
export const countActsByActorAndDay = (
  scope: ActScope,
): Effect.Effect<ActorDayCount[], DatabaseError> =>
  read(
    'Failed to count the acts by contributor and day',
    Prisma.sql`SELECT actor_id AS "actorId", ${DAY} AS day, count(*)::int AS count FROM domain_events WHERE ${acts(scope)} GROUP BY 1, 2`,
  )

/** The last act of each contributor, whenever it was */
export const lastActs = (): Effect.Effect<ActorLastAct[], DatabaseError> =>
  read(
    'Failed to read the last act of each contributor',
    Prisma.sql`SELECT actor_id AS "actorId", max(occurred_at) AS at FROM domain_events WHERE ${acts({})} GROUP BY 1`,
  )

/** The day of the first act the journal holds; none in a journal without any */
export const firstActDay = (): Effect.Effect<string | null, DatabaseError> =>
  Effect.map(
    read<{ day: string | null }>(
      'Failed to read the day of the first act',
      Prisma.sql`SELECT min(${DAY}) AS day FROM domain_events WHERE ${acts({})}`,
    ),
    ([row]) => row?.day ?? null,
  )

/**
 * The subjects that received the most statements over a scope. A statement
 * added before 25 October 2026 does not name its subject and is not counted;
 * a subject that left the site keeps its name and loses its slug.
 */
export const busiestSubjects = (
  scope: Omit<ActScope, 'types'>,
  limit: number,
): Effect.Effect<BusySubject[], DatabaseError> =>
  read(
    'Failed to read the subjects that received the most statements',
    Prisma.sql`
      SELECT s.id, s.title,
             CASE WHEN s.deleted_at IS NULL THEN s.slug END AS slug,
             added.count
      FROM (
        SELECT (payload->>'subjectId')::uuid AS subject_id, count(*)::int AS count
        FROM domain_events
        WHERE ${acts({ ...scope, types: ['StatementAdded'] })} AND payload ? 'subjectId'
        GROUP BY 1
      ) added
      JOIN subjects s ON s.id = added.subject_id
      ORDER BY added.count DESC, s.title
      LIMIT ${limit}`,
  )
