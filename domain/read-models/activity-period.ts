import { dayKey, dayNamed } from '../value-objects/day'
import { OTHERS_QUERY } from './activity-who'
import { ADMIN_HREF } from './hrefs'

/**
 * The stretch of time the admin space reads the activity over, and the days
 * it is made of. A day is named `2026-11-05` and lived in Paris, like every
 * day of the site (`domain/value-objects/day.ts`).
 */

export const ACTIVITY_PERIODS = ['week', 'month', 'all'] as const
export type ActivityPeriod = (typeof ACTIVITY_PERIODS)[number]

const DEFAULT_PERIOD: ActivityPeriod = 'month'

const QUERIES: Record<ActivityPeriod, string> = { week: '7j', month: '30j', all: 'tout' }

const LABELS: Record<ActivityPeriod, string> = {
  week: '7 jours',
  month: '30 jours',
  all: 'Depuis le début',
}

/** How many days a period spans, today included; none for the whole history */
const SPANS: Record<ActivityPeriod, number | null> = { week: 7, month: 30, all: null }

/** The period an address asks for; thirty days when it asks for nothing readable */
export const parseActivityPeriod = (raw: string | undefined): ActivityPeriod =>
  ACTIVITY_PERIODS.find((period) => QUERIES[period] === raw) ?? DEFAULT_PERIOD

/** What a period writes in an address; nothing for the default one */
export const periodQuery = (period: ActivityPeriod): string | undefined =>
  period === DEFAULT_PERIOD ? undefined : QUERIES[period]

export const periodLabel = (period: ActivityPeriod): string => LABELS[period]

export interface ActivityView {
  period: ActivityPeriod
  withoutMe: boolean
}

export const parseActivityView = ({
  periode,
  qui,
}: {
  periode?: string
  qui?: string
}): ActivityView => ({
  period: parseActivityPeriod(periode),
  withoutMe: qui === OTHERS_QUERY,
})

/** The home of the admin space, read over a period */
export function activityHref({ period, withoutMe }: ActivityView): string {
  const query = new URLSearchParams()
  const written = periodQuery(period)
  if (written) query.set('periode', written)
  if (withoutMe) query.set('qui', OTHERS_QUERY)
  return query.size > 0 ? `${ADMIN_HREF}?${query.toString()}` : ADMIN_HREF
}

/** The period as a sentence ends on it: « sur 7 jours », « depuis le début » */
export const periodPhrase = (period: ActivityPeriod): string =>
  period === 'all' ? 'depuis le début' : `sur ${LABELS[period]}`

const ONE_DAY = 24 * 60 * 60 * 1000

/** A named day as the midnight that opens it in UTC, to count from it */
const midnightOf = (day: string): number => dayNamed(day).getTime()

const nameOf = (midnight: number): string => new Date(midnight).toISOString().slice(0, 10)

/** The first day of a period that ends today; none for the whole history */
export function periodStart(period: ActivityPeriod, today: Date): string | null {
  const span = SPANS[period]
  return span === null ? null : nameOf(midnightOf(dayKey(today)) - (span - 1) * ONE_DAY)
}

export interface DayCount {
  day: string
  count: number
}

/** Every day from the first to the last with its count: a day nothing happened on counts zero */
export function dailySeries(counts: readonly DayCount[], first: string, last: string): DayCount[] {
  const byDay = new Map(counts.map(({ day, count }) => [day, count]))
  const series: DayCount[] = []
  for (let midnight = midnightOf(first); midnight <= midnightOf(last); midnight += ONE_DAY) {
    const day = nameOf(midnight)
    series.push({ day, count: byDay.get(day) ?? 0 })
  }
  return series
}

/** The day of a series that counts the most, the earliest of equals; none when nothing happened */
export const busiestDay = (series: readonly DayCount[]): DayCount | null =>
  series.reduce<DayCount | null>(
    (busiest, day) => (day.count > (busiest?.count ?? 0) ? day : busiest),
    null,
  )

/** How many days of a series nothing happened on */
export const quietDays = (series: readonly DayCount[]): number =>
  series.filter(({ count }) => count === 0).length

/** One bar of a chart: a day, or the days it gathers */
export interface ChartBucket {
  from: string
  to: string
  count: number
}

/** Beyond this many days a chart of days no longer reads: it gathers them by week */
const DAILY_BARS_UP_TO = 45
const DAYS_IN_A_WEEK = 7

/** The bars a series draws: one a day while they read, then one a week from its first day */
export function chartBuckets(series: readonly DayCount[]): ChartBucket[] {
  const size = series.length <= DAILY_BARS_UP_TO ? 1 : DAYS_IN_A_WEEK
  const buckets: ChartBucket[] = []
  for (let start = 0; start < series.length; start += size) {
    const days = series.slice(start, start + size)
    buckets.push({
      from: days[0].day,
      to: days[days.length - 1].day,
      count: days.reduce((sum, { count }) => sum + count, 0),
    })
  }
  return buckets
}
