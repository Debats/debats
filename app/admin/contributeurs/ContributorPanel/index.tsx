import { ObjectDeeds, objectLabel } from '../../../../domain/read-models/activity-catalog'
import { one } from '../../../../domain/read-models/activity-who'
import { RosterRow, activeDays } from '../../../../domain/read-models/contributor-roster'
import { journalHref } from '../../../../domain/read-models/journal'
import ActionLink from '../../../../components/ui/ActionLink'
import { counted } from '../../../../lib/count'
import { plural } from '../../../../lib/plural'
import AccountInitials from '../../components/AccountInitials'
import CountedLinks from '../../components/CountedLinks'
import styles from './ContributorPanel.module.css'

interface ContributorPanelProps {
  contributor: RosterRow
  /** Ses actes de la période par type d'objet, du plus touché au moins touché */
  deeds: ObjectDeeds[]
  /** La période, telle qu'une phrase finit dessus : « sur 30 jours » */
  periodPhrase: string
}

/** La fiche d'un compte : son rang, ce qu'il a fait sur la période, et l'accès à son journal. */
export default function ContributorPanel({
  contributor,
  deeds,
  periodPhrase,
}: ContributorPanelProps) {
  const days = activeDays(contributor.series)

  return (
    <section className={styles.card}>
      <div className={styles.identity}>
        <AccountInitials name={contributor.name} size="large" />
        <div className={styles.named}>
          <h2 className={styles.name}>{contributor.name}</h2>
          <p className={styles.rank}>
            {contributor.rank} · {counted(contributor.reputation)}{' '}
            {plural(contributor.reputation, 'point', 'points')}
          </p>
        </div>
      </div>

      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dd className={styles.number}>{counted(contributor.acts)}</dd>
          <dt className={styles.unit}>
            {plural(contributor.acts, 'acte', 'actes')} {periodPhrase}
          </dt>
        </div>
        <div className={styles.stat}>
          <dd className={styles.number}>{counted(days)}</dd>
          <dt className={styles.unit}>
            {plural(days, 'jour actif', 'jours actifs')} sur {counted(contributor.series.length)}
          </dt>
        </div>
      </dl>

      {deeds.length > 0 && (
        <div className={styles.block}>
          <h3 className={styles.label}>Sur quoi</h3>
          <CountedLinks
            links={deeds.map((row) => ({
              key: row.object,
              label: objectLabel(row.object),
              href: journalHref({ who: one(contributor.id), object: row.object }),
              count: row.total,
            }))}
          />
        </div>
      )}

      <ActionLink href={journalHref({ who: one(contributor.id) })} quiet>
        Son journal, acte par acte
      </ActionLink>
    </section>
  )
}
