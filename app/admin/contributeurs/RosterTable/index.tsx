import Link from 'next/link'
import { ActivityPeriod, chartBuckets } from '../../../../domain/read-models/activity-period'
import { RosterRow, contributorsHref } from '../../../../domain/read-models/contributor-roster'
import Sparkline from '../../../../components/charts/Sparkline'
import { counted } from '../../../../lib/count'
import { formatRelativeDate, formatShortDate } from '../../../../lib/format-date'
import { plural } from '../../../../lib/plural'
import AccountInitials from '../../components/AccountInitials'
import styles from './RosterTable.module.css'

interface RosterTableProps {
  /** Du compte le plus actif au moins actif */
  rows: RosterRow[]
  /** Le compte que la page détaille */
  chosenId: string | null
  period: ActivityPeriod
  /** Le jour où le journal commence, tel qu'on l'écrit : avant lui, il ne sait rien des actes */
  journalSince: string | null
  today: Date
}

/** Les comptes du site : rang, réputation, dernier acte, et ce que chacun a fait sur la période. */
export default function RosterTable({
  rows,
  chosenId,
  period,
  journalSince,
  today,
}: RosterTableProps) {
  const never = journalSince ? `Aucun depuis le ${journalSince}` : 'Aucun'

  return (
    <div className={styles.scroller}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col" className={styles.head}>
              Qui
            </th>
            <th scope="col" className={styles.headNumber}>
              Réputation
            </th>
            <th scope="col" className={styles.head}>
              Dernier acte
            </th>
            <th scope="col" className={styles.head}>
              Jour par jour
            </th>
            <th scope="col" className={styles.headNumber}>
              Actes
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={row.id === chosenId ? styles.chosen : styles.row}>
              <th scope="row" className={styles.whoCell}>
                <div className={styles.who}>
                  <AccountInitials name={row.name} />
                  <span className={styles.named}>
                    <Link
                      href={contributorsHref({ period, actorId: row.id })}
                      scroll={false}
                      className={styles.name}
                      aria-current={row.id === chosenId ? 'true' : undefined}
                    >
                      {row.name}
                    </Link>
                    <span className={styles.rank}>
                      {row.rank} · depuis le {formatShortDate(row.joinedAt)}
                    </span>
                  </span>
                </div>
              </th>
              <td className={styles.number}>{counted(row.reputation)}</td>
              <td className={row.lastActAt ? styles.cell : styles.quiet}>
                {row.lastActAt ? formatRelativeDate(row.lastActAt, today) : never}
              </td>
              <td className={styles.cell}>
                <Sparkline
                  counts={chartBuckets(row.series).map(({ count }) => count)}
                  ariaLabel={`${counted(row.acts)} ${plural(row.acts, 'acte', 'actes')} sur la période`}
                />
              </td>
              <td className={styles.number}>{counted(row.acts)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
