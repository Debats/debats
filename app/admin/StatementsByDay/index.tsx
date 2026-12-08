import Link from 'next/link'
import {
  DayCount,
  busiestDay,
  chartBuckets,
  quietDays,
} from '../../../domain/read-models/activity-period'
import { Who } from '../../../domain/read-models/activity-who'
import { journalHref } from '../../../domain/read-models/journal'
import { dayNamed } from '../../../domain/value-objects/day'
import DayBars from '../../../components/charts/DayBars'
import { counted } from '../../../lib/count'
import { formatShortDate, formatWeekday } from '../../../lib/format-date'
import { plural } from '../../../lib/plural'
import styles from './StatementsByDay.module.css'

interface StatementsByDayProps {
  /** Chaque jour de la période, du premier au dernier */
  series: DayCount[]
  who: Who
}

const statements = (count: number) =>
  `${counted(count)} ${plural(count, 'prise de position', 'prises de position')}`

/** Les prises de position publiées, jour après jour, et le jour qui en a reçu le plus. */
export default function StatementsByDay({ series, who }: StatementsByDayProps) {
  // A period that holds no day at all: a first act dated after today
  if (series.length === 0) return null

  const total = series.reduce((sum, { count }) => sum + count, 0)
  const busiest = busiestDay(series)
  const quiet = quietDays(series)
  const span = `${formatShortDate(dayNamed(series[0].day))} – ${formatShortDate(dayNamed(series[series.length - 1].day))}`

  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <h2 className={styles.title}>Prises de position publiées</h2>
        <span className={styles.span}>{span}</span>
      </div>
      <DayBars
        buckets={chartBuckets(series)}
        ariaLabel={`${statements(total)} publiées du ${span}`}
      />
      {busiest ? (
        <p className={styles.reading}>
          Jour le plus chargé :{' '}
          <Link
            href={journalHref({ day: busiest.day, object: 'statement', deed: 'added', who })}
            className={styles.link}
          >
            {formatWeekday(dayNamed(busiest.day))}
          </Link>
          , {statements(busiest.count)}.
          {quiet > 0 && ` ${counted(quiet)} ${plural(quiet, 'jour', 'jours')} sans aucune.`}
        </p>
      ) : (
        <p className={styles.reading}>Aucune prise de position publiée sur la période.</p>
      )}
    </section>
  )
}
