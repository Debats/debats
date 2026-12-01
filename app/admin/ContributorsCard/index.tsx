import Link from 'next/link'
import { ActivityPeriod } from '../../../domain/read-models/activity-period'
import { RosterRow, contributorsHref } from '../../../domain/read-models/contributor-roster'
import ActionLink from '../../../components/ui/ActionLink'
import { counted } from '../../../lib/count'
import { plural } from '../../../lib/plural'
import AccountInitials from '../components/AccountInitials'
import styles from './ContributorsCard.module.css'

interface ContributorsCardProps {
  /** Du compte le plus actif au moins actif */
  rows: RosterRow[]
  period: ActivityPeriod
}

/** Au-delà, la carte renvoie à la page des contributeur·rices */
const SHOWN = 6

/** Les comptes du site et ce que chacun a fait sur la période. */
export default function ContributorsCard({ rows, period }: ContributorsCardProps) {
  return (
    <section className={styles.card}>
      <h2 className={styles.label}>Contributeur·rices</h2>
      <ul className={styles.accounts}>
        {rows.slice(0, SHOWN).map((row) => (
          <li key={row.id} className={styles.account}>
            <AccountInitials name={row.name} size="small" />
            <div className={styles.named}>
              <Link href={contributorsHref({ period, actorId: row.id })} className={styles.name}>
                {row.name}
              </Link>
              <span className={styles.rank}>{row.rank}</span>
            </div>
            <span className={row.acts > 0 ? styles.acts : styles.none}>
              {row.acts > 0
                ? `${counted(row.acts)} ${plural(row.acts, 'acte', 'actes')}`
                : 'aucun acte'}
            </span>
          </li>
        ))}
      </ul>
      <ActionLink href={contributorsHref({ period })} quiet>
        {rows.length > SHOWN ? `Les ${counted(rows.length)} comptes` : 'Voir tout le monde'}
      </ActionLink>
    </section>
  )
}
