import {
  ACT_OBJECTS,
  DEEDS,
  deedLabel,
  objectLabel,
} from '../../../../domain/read-models/activity-catalog'
import { Account } from '../../../../domain/read-models/contributor-roster'
import { JournalView, journalHref } from '../../../../domain/read-models/journal'
import NavSelect from '../../../../components/ui/NavSelect'
import styles from './JournalFilters.module.css'

interface JournalFiltersProps {
  view: JournalView
  accounts: Account[]
}

/**
 * Les trois filtres du journal : qui, sur quoi, quelle nature d'acte. Chacun
 * garde les deux autres et le jour ouvert, et revient à la première page.
 */
export default function JournalFilters({ view, accounts }: JournalFiltersProps) {
  const kept = { ...view, page: 1 }
  const byName = [...accounts].sort((a, b) => a.name.localeCompare(b.name, 'fr'))

  return (
    <div className={styles.filters}>
      <NavSelect
        ariaLabel="Qui"
        value={view.actorId ?? undefined}
        any={{ label: 'Tout le monde', href: journalHref({ ...kept, actorId: null }) }}
        options={byName.map((account) => ({
          value: account.id,
          label: account.name,
          href: journalHref({ ...kept, actorId: account.id }),
        }))}
      />
      <NavSelect
        ariaLabel="Sur quoi"
        value={view.object ?? undefined}
        any={{ label: 'Sur tout', href: journalHref({ ...kept, object: null }) }}
        options={ACT_OBJECTS.map((object) => ({
          value: object,
          label: objectLabel(object),
          href: journalHref({ ...kept, object }),
        }))}
      />
      <NavSelect
        ariaLabel="Quel acte"
        value={view.deed ?? undefined}
        any={{ label: 'Tous les actes', href: journalHref({ ...kept, deed: null }) }}
        options={DEEDS.map((deed) => ({
          value: deed,
          label: deedLabel(deed),
          href: journalHref({ ...kept, deed }),
        }))}
      />
    </div>
  )
}
