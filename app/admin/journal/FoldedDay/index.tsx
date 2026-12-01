import { objectLabel } from '../../../../domain/read-models/activity-catalog'
import { JournalDay } from '../../../../domain/read-models/journal'
import ActionLink from '../../../../components/ui/ActionLink'
import { counted } from '../../../../lib/count'
import styles from './FoldedDay.module.css'

interface FoldedDayProps {
  day: JournalDay
  /** Où le jour s'ouvre seul, acte par acte */
  href: string
}

/** Au-delà, la carte ne détaille plus : le jour ouvert le fera */
const KINDS_SHOWN = 4

/** Un jour trop chargé pour être lu ligne à ligne : ce qu'il contient, et où l'ouvrir. */
export default function FoldedDay({ day, href }: FoldedDayProps) {
  return (
    <div className={styles.folded}>
      <ul className={styles.kinds}>
        {day.deeds.slice(0, KINDS_SHOWN).map((deeds) => (
          <li key={deeds.object} className={styles.kind}>
            {objectLabel(deeds.object)} <span className={styles.count}>{counted(deeds.total)}</span>
          </li>
        ))}
      </ul>
      <ActionLink href={href}>Déplier les {counted(day.count)} actes</ActionLink>
    </div>
  )
}
