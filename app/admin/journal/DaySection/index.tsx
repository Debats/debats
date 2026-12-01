import { EntityCard } from '../../../../domain/read-models/flag-queue'
import {
  JournalDay,
  JournalEntry,
  JournalView,
  journalHref,
} from '../../../../domain/read-models/journal'
import { dayNamed } from '../../../../domain/value-objects/day'
import { counted } from '../../../../lib/count'
import { formatWeekday } from '../../../../lib/format-date'
import { plural } from '../../../../lib/plural'
import EntryRow from '../EntryRow'
import FoldedDay from '../FoldedDay'
import styles from './DaySection.module.css'

interface DaySectionProps {
  day: JournalDay
  /** Les entrées lues de ce jour, de la plus récente à la plus ancienne ; aucune pour un jour replié */
  entries: JournalEntry[]
  /** Le nom de chaque compte, par identifiant */
  names: ReadonlyMap<string, string>
  cards: ReadonlyMap<string, EntityCard>
  view: JournalView
}

/** Un jour du journal : sa date, ce qu'il compte, puis ses entrées — ou son résumé quand il est replié. */
export default function DaySection({ day, entries, names, cards, view }: DaySectionProps) {
  // Un jour ouvert seul se lit en entier, si chargé soit-il
  const folded = day.folded && view.day !== day.day

  return (
    <section className={styles.day}>
      <h2 className={styles.head}>
        {formatWeekday(dayNamed(day.day))}
        <span className={styles.count}>
          {counted(day.count)} {plural(day.count, 'acte', 'actes')}
        </span>
      </h2>
      <div className={styles.card}>
        {folded ? (
          <FoldedDay day={day} href={journalHref({ ...view, day: day.day, page: 1 })} />
        ) : entries.length === 0 ? (
          <p className={styles.none}>Plus aucun acte à cette page.</p>
        ) : (
          <ol className={styles.entries}>
            {entries.map((entry) => (
              <EntryRow
                key={entry.key}
                entry={entry}
                actorName={entry.actorId ? (names.get(entry.actorId) ?? null) : null}
                cards={cards}
                view={view}
              />
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}
