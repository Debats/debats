import { ChartBucket } from '../../../domain/read-models/activity-period'
import { dayNamed } from '../../../domain/value-objects/day'
import { counted } from '../../../lib/count'
import { formatDayMonth } from '../../../lib/format-date'
import styles from './DayBars.module.css'

interface DayBarsProps {
  /** Du plus ancien au plus récent : un jour, ou les jours qu'une barre réunit */
  buckets: ChartBucket[]
  /** Ce que le graphique dit, pour qui ne le voit pas */
  ariaLabel: string
}

/** Sous cette part de la plus haute barre, le nombre ne s'écrit pas au-dessus : il se chevaucherait */
const LABELLED_FROM = 0.1

/** Une date sous l'axe toutes les tant de barres : toutes ne tiendraient pas */
const dated = (index: number, total: number): boolean =>
  index === 0 || index === total - 1 || index % Math.ceil(total / 6) === 0

/**
 * Des barres verticales dans le temps, une par jour ou par semaine. La
 * hauteur d'une barre est sa part de la plus haute ; une barre sans rien ne
 * laisse que l'axe.
 */
export default function DayBars({ buckets, ariaLabel }: DayBarsProps) {
  const max = Math.max(...buckets.map(({ count }) => count), 0)

  return (
    <div className={styles.scroller}>
      <div className={styles.chart} role="img" aria-label={ariaLabel}>
        <div className={styles.bars}>
          {buckets.map((bucket) => (
            <div key={bucket.from} className={styles.column}>
              {max > 0 && bucket.count / max >= LABELLED_FROM && (
                <span className={styles.value}>{counted(bucket.count)}</span>
              )}
              {bucket.count > 0 && (
                <div className={styles.bar} style={{ height: `${(bucket.count / max) * 100}%` }} />
              )}
            </div>
          ))}
        </div>
        <div className={styles.axis}>
          {buckets.map((bucket, index) => (
            <span key={bucket.from} className={styles.tick}>
              {dated(index, buckets.length) && formatDayMonth(dayNamed(bucket.from))}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
