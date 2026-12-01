import { Effect, pipe } from 'effect'
import { TypeTally } from '../../domain/read-models/activity-catalog'
import { rosterOf } from '../../domain/read-models/contributor-roster'
import {
  countActsByActor,
  countActsByActorAndDay,
  firstActDay,
  lastActs,
  tallyActs,
} from './activity'
import { loadAccounts, loadWaitingInvitations } from './contributor-accounts'

interface ContributorsPageQuery {
  /** The first day of the period; the whole journal without */
  from: string | null
  /** The day the page renders on */
  last: string
  /** The contributor the page details; the busiest one without, or when nobody has this id */
  chosenId: string | null
}

/**
 * What the contributors page reads, in one Effect the page runs once: every
 * account with what it did over the period, the one the page details with
 * her acts by type, and the invitations nobody answered.
 */
export const loadContributorsPage = ({ from, last, chosenId }: ContributorsPageQuery) =>
  pipe(
    Effect.all(
      {
        accounts: loadAccounts(),
        counts: countActsByActor({ from }),
        lastActs: lastActs(),
        dayCounts: countActsByActorAndDay({ from }),
        firstDay: firstActDay(),
        invitations: loadWaitingInvitations(),
      },
      { concurrency: 'unbounded' },
    ),
    Effect.flatMap(({ accounts, firstDay, invitations, ...activity }) => {
      // The whole history starts on the day of its first act; an empty journal starts today
      const roster = rosterOf(accounts, activity, { first: from ?? firstDay ?? last, last })
      const chosen = roster.find(({ id }) => id === chosenId) ?? roster[0] ?? null
      const hers = chosen
        ? tallyActs({ from, actorId: chosen.id })
        : Effect.succeed<TypeTally[]>([])
      return Effect.map(hers, (tallies) => ({
        accounts,
        roster,
        chosen,
        tallies,
        firstDay,
        invitations,
      }))
    }),
  )
