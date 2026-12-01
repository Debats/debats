import { Effect } from 'effect'
import { SupabaseClient } from '@supabase/supabase-js'
import { ReviewedEntity } from '../../domain/aggregates/review'
import { REVIEWED_ENTITY_TYPES, ReviewedEntityType } from '../../domain/aggregates/review-events'
import { EntityCard } from '../../domain/read-models/flag-queue'
import {
  jointDeclarationHref,
  occupationFamilyHref,
  themeHref,
} from '../../domain/read-models/hrefs'
import { RecordedAct, RecordedGrant, entityOf } from '../../domain/read-models/journal'
import { DatabaseError } from '../../domain/repositories/errors'
import { Prisma } from '../../prisma/generated/client'
import { databaseError } from '../database/database-error'
import { fetchInChunks } from '../database/in-chunks'
import { getPrismaClient } from '../prisma/client'
import { ActScope, DAY, acts } from './activity'
import { describeEntities } from './flag-queue'

/** The acts of the journal, read line by line for the admin space */

interface ActRow {
  id: bigint
  type: string
  stream_type: string
  stream_id: string
  actor_id: string | null
  occurred_at: Date
  payload: unknown
}

const recorded = (row: ActRow): RecordedAct => ({
  id: Number(row.id),
  type: row.type,
  streamType: row.stream_type,
  streamId: row.stream_id,
  actorId: row.actor_id,
  at: row.occurred_at,
  payload: row.payload,
})

const readActs = (where: Prisma.Sql, slice: Prisma.Sql) =>
  Effect.tryPromise({
    try: async () => {
      const rows = await getPrismaClient().$queryRaw<ActRow[]>(Prisma.sql`
        SELECT id, type, stream_type, stream_id, actor_id, occurred_at, payload
        FROM domain_events
        WHERE ${where}
        ORDER BY id DESC
        ${slice}`)
      return rows.map(recorded)
    },
    catch: (error) => databaseError('Failed to read the acts of the journal', error),
  })

/** Every act of a scope that falls on one of these days, the most recent first */
export function loadActsOfDays(
  scope: ActScope,
  days: readonly string[],
): Effect.Effect<RecordedAct[], DatabaseError> {
  if (days.length === 0) return Effect.succeed([])
  return readActs(Prisma.sql`${acts(scope)} AND ${DAY} IN (${Prisma.join(days)})`, Prisma.empty)
}

/** One page of the acts of a scope, the most recent first */
export const loadActsPage = (
  scope: ActScope,
  { offset, limit }: { offset: number; limit: number },
): Effect.Effect<RecordedAct[], DatabaseError> =>
  readActs(acts(scope), Prisma.sql`LIMIT ${limit} OFFSET ${offset}`)

/**
 * What the commands behind these acts granted: the gains of reputation
 * written between the first and the last of them. A gain is read under who
 * received it, since a moderator's command may reward someone else.
 */
export function loadGrantsAround(
  recordedActs: readonly RecordedAct[],
): Effect.Effect<RecordedGrant[], DatabaseError> {
  if (recordedActs.length === 0) return Effect.succeed([])
  const instants = recordedActs.map(({ at }) => at.getTime())
  const first = new Date(Math.min(...instants))
  const last = new Date(Math.max(...instants))

  return Effect.tryPromise({
    try: () =>
      getPrismaClient().$queryRaw<RecordedGrant[]>(Prisma.sql`
        SELECT stream_id AS "actorId", occurred_at AS at, (payload->>'amount')::int AS amount
        FROM domain_events
        WHERE type = 'ReputationGranted' AND occurred_at BETWEEN ${first} AND ${last}`),
    catch: (error) => databaseError('Failed to read the gains of the journal', error),
  })
}

type Row = Record<string, unknown> & { id: string }

/** How the kinds of entity nobody reviews are read and named */
const UNREVIEWED: Record<
  string,
  { table: string; columns: string; card: (row: Row) => EntityCard }
> = {
  theme: {
    table: 'themes',
    columns: 'id, name, slug',
    card: (row) => ({
      title: row.name as string,
      detail: null,
      href: themeHref(row.slug as string),
      editHref: null,
    }),
  },
  occupation_family: {
    table: 'occupation_families',
    columns: 'id, name, slug',
    card: (row) => ({
      title: row.name as string,
      detail: null,
      href: occupationFamilyHref({ slug: row.slug as string }),
      editHref: null,
    }),
  },
  joint_declaration: {
    table: 'joint_declarations',
    columns: 'id, title, slug',
    card: (row) => ({
      title: row.title as string,
      detail: null,
      href: jointDeclarationHref({ slug: row.slug as string }),
      editHref: null,
    }),
  },
  invitation: {
    table: 'invitations',
    columns: 'id, invitee_name',
    card: (row) => ({
      title: row.invitee_name as string,
      detail: null,
      href: null,
      editHref: null,
    }),
  },
}

const describeUnreviewed = (supabase: SupabaseClient, type: string, ids: string[]) =>
  Effect.tryPromise({
    try: async () => {
      const { table, columns, card } = UNREVIEWED[type]
      const rows = await fetchInChunks<Row>(ids, async (chunk) => {
        const { data, error } = await supabase.from(table).select(columns).in('id', chunk)

        if (error) throw error
        return data as unknown as Row[]
      })
      return rows.map((row) => [row.id, card(row)] as const)
    },
    catch: (error) => databaseError(`Failed to describe the ${type}s of the journal`, error),
  })

const isReviewed = (type: string): type is ReviewedEntityType =>
  (REVIEWED_ENTITY_TYPES as readonly string[]).includes(type)

/**
 * What each act is about, by the id of its entity, as the flag queue names
 * an entity. An entity the tables no longer hold (a theme deleted, a family
 * of occupations removed) has no entry: the line then says the act alone.
 */
export function describeActs(
  supabase: SupabaseClient,
  recordedActs: readonly RecordedAct[],
): Effect.Effect<Map<string, EntityCard>, DatabaseError> {
  const reviewed: ReviewedEntity[] = []
  const others = new Map<string, Set<string>>()
  for (const recordedAct of recordedActs) {
    const entity = entityOf(recordedAct)
    if (!entity) continue
    if (isReviewed(entity.type)) reviewed.push({ type: entity.type, id: entity.id })
    else if (entity.type in UNREVIEWED) {
      others.set(entity.type, (others.get(entity.type) ?? new Set()).add(entity.id))
    }
  }

  return Effect.map(
    Effect.all(
      [
        describeEntities(supabase, dedupe(reviewed)),
        Effect.forEach(
          Array.from(others),
          ([type, ids]) => describeUnreviewed(supabase, type, Array.from(ids)),
          { concurrency: 'unbounded' },
        ),
      ],
      { concurrency: 'unbounded' },
    ),
    ([cards, kinds]) => new Map([...Array.from(cards), ...kinds.flat()]),
  )
}

const dedupe = (entities: readonly ReviewedEntity[]): ReviewedEntity[] =>
  Array.from(new Map(entities.map((entity) => [entity.id, entity])).values())
