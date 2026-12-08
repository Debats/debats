import { isExpired } from '../entities/invitation'
import { Rank, getRank } from '../reputation/permissions'
import { dayOf } from '../value-objects/day'
import { ActivityPeriod, DayCount, dailySeries, periodQuery } from './activity-period'
import { ADMIN_CONTRIBUTORS_HREF } from './hrefs'

/**
 * Who contributes: every account of the site with what it did over a period,
 * and the invitations nobody answered yet.
 */

export interface ContributorsParams {
  periode?: string
  qui?: string
}

/** The roster read over a period, one contributor chosen or none */
export function contributorsHref({
  period,
  actorId,
}: {
  period: ActivityPeriod
  actorId?: string | null
}): string {
  const query = new URLSearchParams()
  const written = periodQuery(period)
  if (written) query.set('periode', written)
  if (actorId) query.set('qui', actorId)
  const search = query.toString()
  return search ? `${ADMIN_CONTRIBUTORS_HREF}?${search}` : ADMIN_CONTRIBUTORS_HREF
}

/** An account, as the site holds it */
export interface Account {
  id: string
  /** The name the admin space reads it under */
  name: string
  reputation: number
  joinedAt: Date
}

/** How many acts one contributor did; nobody's for what the site wrote by itself */
export interface ActorCount {
  actorId: string | null
  count: number
}

export interface ActorLastAct {
  actorId: string | null
  at: Date
}

export interface ActorDayCount {
  actorId: string | null
  day: string
  count: number
}

/** What the journal says of the contributors over a period */
export interface ContributorsActivity {
  counts: readonly ActorCount[]
  /** The last act of each contributor, whenever it was */
  lastActs: readonly ActorLastAct[]
  dayCounts: readonly ActorDayCount[]
}

export interface RosterRow extends Account {
  rank: Rank
  /** Her acts over the period */
  acts: number
  lastActAt: Date | null
  /** Her acts day by day over the period */
  series: DayCount[]
}

/** Every account with what it did from a first day to a last, the busiest first, then the best known */
export function rosterOf(
  accounts: readonly Account[],
  { counts, lastActs, dayCounts }: ContributorsActivity,
  { first, last }: { first: string; last: string },
): RosterRow[] {
  const acts = new Map(counts.map(({ actorId, count }) => [actorId, count]))
  const lastAct = new Map(lastActs.map(({ actorId, at }) => [actorId, at]))

  return accounts
    .map((account) => ({
      ...account,
      rank: getRank(account.reputation),
      acts: acts.get(account.id) ?? 0,
      lastActAt: lastAct.get(account.id) ?? null,
      series: dailySeries(
        dayCounts.filter(({ actorId }) => actorId === account.id),
        first,
        last,
      ),
    }))
    .sort((a, b) => b.acts - a.acts || b.reputation - a.reputation)
}

/** How many accounts did something over the period */
export const countActive = (rows: readonly RosterRow[]): number =>
  rows.filter(({ acts }) => acts > 0).length

/** How many days of a series something was done on */
export const activeDays = (series: readonly DayCount[]): number =>
  series.filter(({ count }) => count > 0).length

const ONE_DAY = 24 * 60 * 60 * 1000

/** Since how many days of the site an invitation waits: sent today, it waits zero */
export const waitingDays = (sentAt: Date, today: Date): number =>
  Math.round((dayOf(today).getTime() - dayOf(sentAt).getTime()) / ONE_DAY)

/** An invitation nobody answered, as the admin space reads it */
export interface PendingInvitation {
  id: string
  inviteeName: string
  inviterName: string | null
  invitedAt: Date
  /** The last time it was sent again; null for one sent once */
  resentAt: Date | null
  /** Since it was first sent, in days of the site */
  waiting: number
  /** Its link no longer opens an account */
  expired: boolean
}

/** An invitation nobody answered, as its table holds it */
export interface WaitingInvitation {
  id: string
  inviterId: string
  inviteeName: string
  status: 'pending'
  createdAt: Date
  sentAt: Date
}

/** The invitations nobody answered, the most recent first, judged on the day the page renders */
export const pendingInvitations = (
  invitations: readonly WaitingInvitation[],
  names: ReadonlyMap<string, string>,
  today: Date,
): PendingInvitation[] =>
  [...invitations]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((invitation) => ({
      id: invitation.id,
      inviteeName: invitation.inviteeName,
      inviterName: names.get(invitation.inviterId) ?? null,
      invitedAt: invitation.createdAt,
      resentAt: invitation.sentAt > invitation.createdAt ? invitation.sentAt : null,
      waiting: waitingDays(invitation.createdAt, today),
      expired: isExpired(invitation, today),
    }))
