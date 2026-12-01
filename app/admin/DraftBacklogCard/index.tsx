import { DraftBacklog, DraftCohort, cohortShares } from '../../../domain/read-models/activity-pulse'
import { DRAFTS_PATH } from '../../../domain/read-models/drafts-view'
import ShareStrip from '../../../components/charts/ShareStrip'
import Button from '../../../components/ui/Button'
import { counted } from '../../../lib/count'
import { formatDate } from '../../../lib/format-date'
import { plural } from '../../../lib/plural'
import styles from './DraftBacklogCard.module.css'

interface DraftBacklogCardProps {
  backlog: DraftBacklog
  /** Ce que sont devenus les brouillons proposés sur la période */
  cohort: DraftCohort
  /** La période, telle qu'une phrase finit dessus : « sur 30 jours » */
  periodPhrase: string
}

/** Ce qui attend une relecture, et ce que la relecture a fait de ce qui est arrivé sur la période. */
export default function DraftBacklogCard({ backlog, cohort, periodPhrase }: DraftBacklogCardProps) {
  const shares = cohortShares(cohort)

  return (
    <section className={styles.card}>
      <h2 className={styles.label}>À relire</h2>
      <p className={styles.headline}>
        <span className={styles.number}>{counted(backlog.waiting)}</span>
        {plural(backlog.waiting, 'brouillon en attente', 'brouillons en attente')}
      </p>
      {backlog.oldestSince && (
        <p className={styles.oldest}>
          Le plus ancien attend depuis le {formatDate(backlog.oldestSince)}.
        </p>
      )}

      {cohort.proposed > 0 && (
        <div className={styles.block}>
          <p className={styles.caption}>
            {counted(cohort.proposed)}{' '}
            {plural(cohort.proposed, 'brouillon proposé', 'brouillons proposés')} {periodPhrase}
          </p>
          <ShareStrip shares={shares} size="thin" />
          <dl className={styles.lines}>
            {shares.map((share) => (
              <div key={share.key} className={styles.line}>
                <dt>{share.label}</dt>
                <dd className={styles.count}>{counted(share.count)}</dd>
              </div>
            ))}
            <div className={styles.lineQuiet}>
              <dt>Encore en attente</dt>
              <dd className={styles.count}>{counted(cohort.waiting)}</dd>
            </div>
          </dl>
        </div>
      )}

      {backlog.subjects.length > 0 && (
        <div className={styles.block}>
          <p className={styles.caption}>Les sujets qui attendent le plus</p>
          <dl className={styles.lines}>
            {backlog.subjects.map((subject) => (
              <div key={subject.title} className={styles.line}>
                <dt>{subject.title}</dt>
                <dd className={styles.count}>{counted(subject.count)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div>
        <Button href={DRAFTS_PATH}>Ouvrir la file</Button>
      </div>
    </section>
  )
}
