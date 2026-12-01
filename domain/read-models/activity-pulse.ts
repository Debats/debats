/**
 * What the home of the admin space reads beside the journal: the drafts the
 * agent proposed and what review made of them. Drafts are not in the journal
 * (`draft_statements` is process state), so they are counted from their table.
 */

export interface StatusCount {
  status: string
  count: number
}

/** The drafts proposed over a period, by what became of them since */
export interface DraftCohort {
  proposed: number
  validated: number
  /** Sent back to the agent with a note */
  sentBack: number
  rejected: number
  waiting: number
}

/** What became of the drafts proposed over a period, read from their status today */
export function draftCohort(counts: readonly StatusCount[]): DraftCohort {
  const of = (status: string) =>
    counts.filter((count) => count.status === status).reduce((sum, { count }) => sum + count, 0)
  return {
    proposed: counts.reduce((sum, { count }) => sum + count, 0),
    validated: of('validated'),
    sentBack: of('revision_requested'),
    rejected: of('rejected'),
    waiting: of('pending'),
  }
}

export interface CohortShare {
  key: 'validated' | 'sentBack' | 'rejected'
  label: string
  count: number
  /** Its part of the drafts proposed, between 0 and 1 */
  share: number
}

/** The drafts settled as parts of those proposed; what still waits is what the strip leaves empty */
export function cohortShares(cohort: DraftCohort): CohortShare[] {
  const part = (count: number) => (cohort.proposed === 0 ? 0 : count / cohort.proposed)
  return [
    { key: 'validated', label: 'Validés', count: cohort.validated, share: part(cohort.validated) },
    {
      key: 'sentBack',
      label: 'Renvoyés à l’agent',
      count: cohort.sentBack,
      share: part(cohort.sentBack),
    },
    { key: 'rejected', label: 'Rejetés', count: cohort.rejected, share: part(cohort.rejected) },
  ]
}

/** What waits for a review, whenever it was proposed */
export interface DraftBacklog {
  waiting: number
  /** When the oldest draft still waiting was proposed */
  oldestSince: Date | null
  /** The subjects the most drafts wait on */
  subjects: { title: string; count: number }[]
}

/** A subject that received statements over a period */
export interface BusySubject {
  id: string
  title: string
  /** Null once the subject left the site: it keeps its name and loses its link */
  slug: string | null
  count: number
}
