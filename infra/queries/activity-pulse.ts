import { Effect } from 'effect'
import {
  busiestSubjects,
  countActsByActor,
  countActsByDay,
  firstActDay,
  tallyActs,
} from './activity'
import { loadAccounts, loadWaitingInvitations } from './contributor-accounts'
import { countDraftsProposed, loadDraftBacklog } from './draft-backlog'

/** How many subjects the home of the admin space ranks */
const SUBJECTS_RANKED = 10

/**
 * Everything the home of the admin space reads, in one Effect the page runs
 * once: the acts since a day of the site (the whole journal without), and
 * what waits whatever the period.
 */
export const loadActivityPulse = (from: string | null) =>
  Effect.all(
    {
      tallies: tallyActs({ from }),
      statementsByDay: countActsByDay({ from, types: ['StatementAdded'] }),
      actorCounts: countActsByActor({ from }),
      subjects: busiestSubjects({ from }, SUBJECTS_RANKED),
      firstDay: firstActDay(),
      accounts: loadAccounts(),
      backlog: loadDraftBacklog(),
      proposed: countDraftsProposed(from),
      invitations: loadWaitingInvitations(),
    },
    { concurrency: 'unbounded' },
  )

export type ActivityPulse = Effect.Effect.Success<ReturnType<typeof loadActivityPulse>>
