import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Effect } from 'effect'
import { confirmed, flagged, reviewStream } from '../../domain/aggregates/review'
import { ReviewEvent } from '../../domain/aggregates/review-events'
import { runUnitOfWork } from '../events/unit-of-work'
import { getPrismaClient } from '../prisma/client'
import {
  countActsByActor,
  countActsByActorAndDay,
  countActsByDay,
  firstActDay,
  lastActs,
  tallyActs,
  tallyActsByDay,
} from './activity'
import { loadActsOfDays, loadActsPage } from './journal'

/** Runs against the local database (`npm run test:db`), on two contributors the seed provides */
const hasDatabase = Boolean(process.env.DATABASE_URL)
const prisma = () => getPrismaClient()

/** Far enough ahead for nothing else in the journal to fall there */
const FROM = '2099-03-01'

const first = crypto.randomUUID()
const second = crypto.randomUUID()
const backfilled = crypto.randomUUID()

const byKey = <Row>(rows: Row[], key: (row: Row) => string) =>
  [...rows].sort((a, b) => key(a).localeCompare(key(b)))

describe.skipIf(!hasDatabase)('the activity read from the journal', () => {
  let nadia = ''
  let camille = ''

  const write = (
    entityId: string,
    actorId: string,
    revision: number,
    event: ReviewEvent,
    occurredAt: string,
    metadata?: Record<string, unknown>,
  ) =>
    Effect.runPromise(
      runUnitOfWork((journal) =>
        journal.append(reviewStream(entityId), revision, [event], {
          actorId,
          occurredAt: new Date(occurredAt),
          metadata,
        }),
      ),
    )

  beforeAll(async () => {
    const two = await prisma().contributors.findMany({ select: { id: true }, take: 2 })
    nadia = two[0].id
    camille = two[1].id
    await write(first, nadia, 0, confirmed('statement'), '2099-03-10T10:00:00Z')
    // 23:30 UTC is already 11 March in Paris
    await write(second, nadia, 0, confirmed('subject'), '2099-03-10T23:30:00Z')
    await write(
      first,
      camille,
      1,
      flagged('statement', {
        flagId: crypto.randomUUID(),
        reason: 'other',
        comment: 'Une remarque de test, assez longue.',
      }),
      '2099-03-11T09:00:00Z',
    )
    // What the journal took over from the tables, dated the day it was done
    await write(backfilled, nadia, 0, confirmed('subject'), '2099-02-20T10:00:00Z', {
      source: 'backfill',
    })
  })

  afterAll(async () => {
    const entities = { in: [first, second, backfilled] }
    await prisma().confirmations.deleteMany({ where: { entity_id: entities } })
    await prisma().flags.deleteMany({ where: { entity_id: entities } })
    await prisma().domain_events.deleteMany({
      where: { stream_type: 'review', stream_id: entities },
    })
    await prisma().$disconnect()
  })

  it('tallies the acts by type', async () => {
    const tallies = await Effect.runPromise(tallyActs({ from: FROM }))

    expect(byKey(tallies, ({ type }) => type)).toEqual([
      { type: 'Confirmed', count: 2 },
      { type: 'Flagged', count: 1 },
    ])
  })

  it('counts what the journal took over from the tables, on the day it was done', async () => {
    expect(
      await Effect.runPromise(countActsByDay({ from: '2099-02-01', to: '2099-02-28' })),
    ).toEqual([{ day: '2099-02-20', count: 1 }])
  })

  it('keeps the acts of one contributor', async () => {
    expect(await Effect.runPromise(tallyActs({ from: FROM, actorId: camille }))).toEqual([
      { type: 'Flagged', count: 1 },
    ])
  })

  it('leaves out the acts of one contributor, and keeps everyone else’s', async () => {
    expect(await Effect.runPromise(tallyActs({ from: FROM, exceptActorId: nadia }))).toEqual([
      { type: 'Flagged', count: 1 },
    ])
  })

  it('keeps the acts of some types, and none when no type is kept', async () => {
    expect(await Effect.runPromise(tallyActs({ from: FROM, types: ['Flagged'] }))).toEqual([
      { type: 'Flagged', count: 1 },
    ])
    expect(await Effect.runPromise(tallyActs({ from: FROM, types: [] }))).toEqual([])
  })

  it('counts the acts on the day of the site they fall on', async () => {
    const days = await Effect.runPromise(countActsByDay({ from: FROM }))

    expect(byKey(days, ({ day }) => day)).toEqual([
      { day: '2099-03-10', count: 1 },
      { day: '2099-03-11', count: 2 },
    ])
  })

  it('stops at the last day asked, the whole of it', async () => {
    expect(
      await Effect.runPromise(countActsByDay({ from: '2099-03-10', to: '2099-03-10' })),
    ).toEqual([{ day: '2099-03-10', count: 1 }])
    expect(
      await Effect.runPromise(countActsByDay({ from: '2099-03-11', to: '2099-03-11' })),
    ).toEqual([{ day: '2099-03-11', count: 2 }])
  })

  it('ends a day at the next midnight of Paris, even on the day the clocks change', async () => {
    // 29 March 2099 lasts 23 hours in Paris: 22:30 UTC is already the 30th there
    const late = crypto.randomUUID()
    await write(late, nadia, 0, confirmed('subject'), '2099-03-29T22:30:00Z')
    try {
      expect(
        await Effect.runPromise(countActsByDay({ from: '2099-03-29', to: '2099-03-29' })),
      ).toEqual([])
      expect(
        await Effect.runPromise(countActsByDay({ from: '2099-03-30', to: '2099-03-30' })),
      ).toEqual([{ day: '2099-03-30', count: 1 }])
    } finally {
      await prisma().confirmations.deleteMany({ where: { entity_id: late } })
      await prisma().domain_events.deleteMany({
        where: { stream_type: 'review', stream_id: late },
      })
    }
  })

  it('tallies each day by type', async () => {
    const tallies = await Effect.runPromise(tallyActsByDay({ from: FROM }))

    expect(byKey(tallies, ({ day, type }) => day + type)).toEqual([
      { day: '2099-03-10', type: 'Confirmed', count: 1 },
      { day: '2099-03-11', type: 'Confirmed', count: 1 },
      { day: '2099-03-11', type: 'Flagged', count: 1 },
    ])
  })

  it('counts the acts of each contributor, over the period and day by day', async () => {
    const counts = await Effect.runPromise(countActsByActor({ from: FROM }))
    const byDay = await Effect.runPromise(countActsByActorAndDay({ from: FROM }))

    expect(new Map(counts.map(({ actorId, count }) => [actorId, count]))).toEqual(
      new Map([
        [nadia, 2],
        [camille, 1],
      ]),
    )
    expect(byDay.filter(({ actorId }) => actorId === nadia)).toHaveLength(2)
  })

  it('reads the last act of each contributor, whenever it was', async () => {
    const last = await Effect.runPromise(lastActs())

    expect(last.find(({ actorId }) => actorId === camille)?.at).toEqual(
      new Date('2099-03-11T09:00:00Z'),
    )
  })

  it('knows the day of the first act of the journal', async () => {
    const day = await Effect.runPromise(firstActDay())

    expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(day! <= '2099-03-10').toBe(true)
  })

  it('reads the acts of some days, the most recent first', async () => {
    const acts = await Effect.runPromise(loadActsOfDays({ from: FROM }, ['2099-03-11']))

    expect(acts.map(({ type, actorId, streamId }) => [type, actorId, streamId])).toEqual([
      ['Flagged', camille, first],
      ['Confirmed', nadia, second],
    ])
    expect(acts[1]).toMatchObject({
      streamType: 'review',
      at: new Date('2099-03-10T23:30:00Z'),
      payload: { entityType: 'subject' },
    })
  })

  it('reads no act of no day', async () => {
    expect(await Effect.runPromise(loadActsOfDays({ from: FROM }, []))).toEqual([])
  })

  it('reads the acts by pages', async () => {
    const page = await Effect.runPromise(loadActsPage({ from: FROM }, { offset: 1, limit: 1 }))

    expect(page.map(({ streamId }) => streamId)).toEqual([second])
  })
})
