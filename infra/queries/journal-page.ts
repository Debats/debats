import { Effect, pipe } from 'effect'
import { SupabaseClient } from '@supabase/supabase-js'
import { actTypes } from '../../domain/read-models/activity-catalog'
import { actorsOf } from '../../domain/read-models/activity-who'
import {
  ACTS_PER_PAGE,
  JournalDay,
  JournalView,
  RecordedAct,
  entriesByDay,
  entriesOf,
  journalDays,
  pageOfDays,
} from '../../domain/read-models/journal'
import { DatabaseError } from '../../domain/repositories/errors'
import { ActScope, tallyActsByDay } from './activity'
import { loadAccounts } from './contributor-accounts'
import { describeActs, loadActsOfDays, loadActsPage, loadGrantsAround } from './journal'

/** The acts a view keeps, whatever the day */
const scopeOf = (view: JournalView, readerId: string): ActScope => ({
  ...actorsOf(view.who, readerId),
  types: actTypes({ object: view.object, deed: view.deed }),
})

/** The days a view shows, the acts it reads line by line, and whether more are left */
const shownBy = (
  view: JournalView,
  scope: ActScope,
  days: JournalDay[],
): { shown: JournalDay[]; more: boolean; acts: Effect.Effect<RecordedAct[], DatabaseError> } => {
  if (view.day) {
    // One day opened alone: every act of it by pages, however heavy
    const shown = days.filter(({ day }) => day === view.day)
    const read = view.page * ACTS_PER_PAGE
    return {
      shown,
      more: (shown[0]?.count ?? 0) > read,
      acts: loadActsPage(
        { ...scope, from: view.day, to: view.day },
        { offset: read - ACTS_PER_PAGE, limit: ACTS_PER_PAGE },
      ),
    }
  }
  const page = pageOfDays(days, view.page)
  return {
    shown: page.days,
    more: page.more,
    // A folded day says what it holds and opens alone: its acts are not read here
    acts: loadActsOfDays(
      scope,
      page.days.filter(({ folded }) => !folded).map(({ day }) => day),
    ),
  }
}

/**
 * What the journal page reads, in one Effect the page runs once: every day
 * of the view with what it holds, the days shown, and the entries of those
 * read line by line — who did what, on what, and what it earned.
 */
export const loadJournalPage = (supabase: SupabaseClient, view: JournalView, readerId: string) =>
  pipe(
    Effect.all(
      { tallies: tallyActsByDay(scopeOf(view, readerId)), accounts: loadAccounts() },
      { concurrency: 'unbounded' },
    ),
    Effect.flatMap(({ tallies, accounts }) => {
      const days = journalDays(tallies)
      const { shown, more, acts } = shownBy(view, scopeOf(view, readerId), days)
      return pipe(
        acts,
        Effect.flatMap((recorded) =>
          Effect.all(
            { grants: loadGrantsAround(recorded), cards: describeActs(supabase, recorded) },
            { concurrency: 'unbounded' },
          ).pipe(
            Effect.map(({ grants, cards }) => ({
              accounts,
              tallies,
              days,
              shown,
              more,
              entries: entriesByDay(entriesOf(recorded, grants)),
              cards,
            })),
          ),
        ),
      )
    }),
  )

export type JournalPage = Effect.Effect.Success<ReturnType<typeof loadJournalPage>>
