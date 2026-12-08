import { describe, it, expect, afterAll } from 'vitest'
import { Effect } from 'effect'
import { countActs } from '../../domain/read-models/activity-catalog'
import { DAYS_PER_PAGE, parseJournalView } from '../../domain/read-models/journal'
import { dayKey } from '../../domain/value-objects/day'
import { getPrismaClient } from '../prisma/client'
import { createAdminSupabaseClient } from '../supabase/admin'
import { loadActivityPulse } from './activity-pulse'
import { loadContributorsPage } from './contributors-page'
import { loadJournalPage } from './journal-page'

/** Runs against the local database (`npm run test:db`), on the journal it holds */
const hasDatabase = Boolean(process.env.DATABASE_URL)

/** Who reads the page, when the view leaves nobody out */
const READER = crypto.randomUUID()

const sum = (counts: readonly { count: number }[]) =>
  counts.reduce((total, { count }) => total + count, 0)

/** The contributor who did the most, what the site wrote by itself set aside */
const busiestOf = (counts: readonly { actorId: string | null; count: number }[]) => {
  const [busiest] = counts
    .flatMap(({ actorId, count }) => (actorId ? [{ actorId, count }] : []))
    .sort((a, b) => b.count - a.count)
  return busiest
}

describe.skipIf(!hasDatabase)('what the pages of the admin space read', () => {
  afterAll(async () => {
    await getPrismaClient().$disconnect()
  })

  it('counts the same acts by type and by contributor', async () => {
    const pulse = await Effect.runPromise(loadActivityPulse({ from: null }))

    expect(countActs(pulse.tallies)).toBeGreaterThan(0)
    expect(sum(pulse.actorCounts)).toBe(countActs(pulse.tallies))
    expect(sum(pulse.statementsByDay)).toBe(
      pulse.tallies.find(({ type }) => type === 'StatementAdded')?.count ?? 0,
    )
  }, 30_000)

  it('leaves the busiest contributor out of everything it counts', async () => {
    const everyone = await Effect.runPromise(loadActivityPulse({ from: null }))
    const busiest = busiestOf(everyone.actorCounts)

    const others = await Effect.runPromise(
      loadActivityPulse({ from: null, exceptActorId: busiest.actorId }),
    )

    expect(countActs(others.tallies)).toBe(countActs(everyone.tallies) - busiest.count)
    expect(others.actorCounts.map(({ actorId }) => actorId)).not.toContain(busiest.actorId)
    expect(sum(others.statementsByDay)).toBe(
      others.tallies.find(({ type }) => type === 'StatementAdded')?.count ?? 0,
    )
  }, 30_000)

  it('reads the journal without who reads it, or of one contributor alone', async () => {
    const supabase = createAdminSupabaseClient()
    const { actorCounts } = await Effect.runPromise(loadActivityPulse({ from: null }))
    const reader = busiestOf(actorCounts)

    const everyone = await Effect.runPromise(
      loadJournalPage(supabase, parseJournalView({}), READER),
    )
    const others = await Effect.runPromise(
      loadJournalPage(supabase, parseJournalView({ qui: 'sauf-moi' }), reader.actorId),
    )
    const hers = await Effect.runPromise(
      loadJournalPage(supabase, parseJournalView({ qui: reader.actorId }), reader.actorId),
    )

    expect(sum(others.days)).toBe(sum(everyone.days) - reader.count)
    expect(sum(hers.days)).toBe(reader.count)
  }, 60_000)

  it('ranks the subjects that received the most statements, the most first', async () => {
    const { subjects } = await Effect.runPromise(loadActivityPulse({ from: null }))

    expect(subjects.length).toBeGreaterThan(0)
    expect(subjects.map(({ count }) => count)).toEqual(
      subjects.map(({ count }) => count).sort((a, b) => b - a),
    )
  }, 30_000)

  it('reads a page of days, with the entries of those it does not fold', async () => {
    const journal = await Effect.runPromise(
      loadJournalPage(createAdminSupabaseClient(), parseJournalView({}), READER),
    )

    expect(journal.shown.length).toBeGreaterThan(0)
    expect(journal.shown.length).toBeLessThanOrEqual(DAYS_PER_PAGE)
    for (const day of journal.shown) {
      const entries = journal.entries.get(day.day) ?? []
      const read = entries.reduce((total, entry) => total + entry.acts.length, 0)
      expect(read).toBe(day.folded ? 0 : day.count)
      for (const entry of entries) expect(dayKey(entry.at)).toBe(day.day)
    }
  }, 60_000)

  it('opens a folded day alone, by pages of acts', async () => {
    const supabase = createAdminSupabaseClient()
    const { days } = await Effect.runPromise(
      loadJournalPage(supabase, parseJournalView({}), READER),
    )
    const heavy = days.find(({ folded }) => folded)
    if (!heavy) return

    const opened = await Effect.runPromise(
      loadJournalPage(supabase, parseJournalView({ jour: heavy.day }), READER),
    )

    expect(opened.shown.map(({ day }) => day)).toEqual([heavy.day])
    expect((opened.entries.get(heavy.day) ?? []).length).toBeGreaterThan(0)
    expect(Array.from(opened.entries.keys())).toEqual([heavy.day])
  }, 60_000)

  it('details the busiest contributor when none is chosen, with her acts by type', async () => {
    const page = await Effect.runPromise(
      loadContributorsPage({ from: null, last: dayKey(new Date()), chosenId: null }),
    )

    expect(page.chosen).toEqual(page.roster[0])
    expect(countActs(page.tallies)).toBe(page.chosen?.acts)
    expect(sum(page.chosen?.series ?? [])).toBe(page.chosen?.acts)
  }, 30_000)

  it('details the contributor chosen', async () => {
    const last = dayKey(new Date())
    const { roster } = await Effect.runPromise(
      loadContributorsPage({ from: null, last, chosenId: null }),
    )
    const other = roster[roster.length - 1]

    const page = await Effect.runPromise(
      loadContributorsPage({ from: null, last, chosenId: other.id }),
    )

    expect(page.chosen?.id).toBe(other.id)
  }, 30_000)
})
