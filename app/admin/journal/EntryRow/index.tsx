import Link from 'next/link'
import { one } from '../../../../domain/read-models/activity-who'
import { EntityCard } from '../../../../domain/read-models/flag-queue'
import { JournalEntry, JournalView, journalHref } from '../../../../domain/read-models/journal'
import { counted } from '../../../../lib/count'
import { formatTime } from '../../../../lib/format-date'
import AccountInitials from '../../components/AccountInitials'
import ActLine from '../ActLine'
import styles from './EntryRow.module.css'

interface EntryRowProps {
  entry: JournalEntry
  /** Le nom de qui a agi ; rien pour ce que le site a écrit de lui-même */
  actorName: string | null
  cards: ReadonlyMap<string, EntityCard>
  /** La vue en cours, pour que le nom mène au journal de cette personne sans perdre les filtres */
  view: JournalView
}

/** Ce que le site écrit sans que personne ne l'ait décidé */
const THE_SITE = 'Le site'

/** Une entrée du journal : ce qu'une personne a fait à un instant, et ce que ça lui a rapporté. */
export default function EntryRow({ entry, actorName, cards, view }: EntryRowProps) {
  return (
    <li className={styles.entry}>
      <time className={styles.time} dateTime={entry.at.toISOString()}>
        {formatTime(entry.at)}
      </time>
      <span className={styles.initials}>
        <AccountInitials name={actorName ?? THE_SITE} size="small" />
      </span>
      <div className={styles.body}>
        <p className={styles.who}>
          {entry.actorId && actorName ? (
            <Link
              href={journalHref({ ...view, who: one(entry.actorId), page: 1 })}
              className={styles.name}
            >
              {actorName}
            </Link>
          ) : (
            <span className={styles.site}>{THE_SITE}</span>
          )}
          {entry.gained !== 0 && (
            <span className={styles.gained}>
              {entry.gained > 0 ? '+' : '−'}
              {counted(Math.abs(entry.gained))} pts
            </span>
          )}
        </p>
        <ul className={styles.acts}>
          {entry.acts.map((act) => (
            <ActLine key={act.id} act={act} cards={cards} />
          ))}
        </ul>
      </div>
    </li>
  )
}
