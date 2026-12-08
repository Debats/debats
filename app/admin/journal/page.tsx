import { Metadata } from 'next'
import { Effect } from 'effect'
import { deedsByObject, objectLabel } from '../../../domain/read-models/activity-catalog'
import {
  JournalParams,
  busiestDays,
  journalHref,
  parseJournalView,
} from '../../../domain/read-models/journal'
import { dayNamed } from '../../../domain/value-objects/day'
import { loadJournalPage } from '../../../infra/queries/journal-page'
import { createAdminSupabaseClient } from '../../../infra/supabase/admin'
import ContentWithSidebar from '../../../components/layout/ContentWithSidebar'
import PageHero from '../../../components/layout/PageHero'
import ActionLink from '../../../components/ui/ActionLink'
import Button from '../../../components/ui/Button'
import { counted } from '../../../lib/count'
import { formatDate, formatShortDate } from '../../../lib/format-date'
import { plural } from '../../../lib/plural'
import { requireAdmin } from '../require-admin'
import CountedLinksCard from '../components/CountedLinksCard'
import DaySection from './DaySection'
import JournalFilters from './JournalFilters'
import styles from './journal.module.css'

export const metadata: Metadata = {
  title: 'Journal',
  robots: { index: false, follow: false },
}

interface Props {
  searchParams: Promise<JournalParams>
}

/** How many of the heaviest days the rail names */
const HEAVIEST_DAYS = 5

/** The journal of the admin space: every act of contribution, the most recent first */
export default async function AdminJournalPage({ searchParams }: Props) {
  const reader = await requireAdmin()

  const view = parseJournalView(await searchParams)
  const journal = await Effect.runPromise(
    loadJournalPage(createAdminSupabaseClient(), view, reader.id),
  )

  const names = new Map(journal.accounts.map(({ id, name }) => [id, name]))
  const total = journal.days.reduce((sum, { count }) => sum + count, 0)
  const oldest = journal.days[journal.days.length - 1]

  return (
    <>
      <PageHero
        title="Journal"
        intro="Chaque acte de contribution, du plus récent au plus ancien."
        aside={
          oldest && (
            <p className={styles.total}>
              {counted(total)} {plural(total, 'acte', 'actes')} depuis le{' '}
              {formatShortDate(dayNamed(oldest.day))}
            </p>
          )
        }
      >
        <JournalFilters view={view} accounts={journal.accounts} />
      </PageHero>

      <ContentWithSidebar
        topMargin
        hideLatestStatements
        aside={
          <>
            <CountedLinksCard
              title="Jours les plus chargés"
              links={busiestDays(journal.days, HEAVIEST_DAYS).map((day) => ({
                key: day.day,
                label: formatDate(dayNamed(day.day)),
                href: journalHref({ ...view, day: day.day, page: 1 }),
                count: day.count,
              }))}
            />
            <CountedLinksCard
              title="Sur quoi"
              links={deedsByObject(journal.tallies).map((deeds) => ({
                key: deeds.object,
                label: objectLabel(deeds.object),
                href: journalHref({ ...view, object: deeds.object, day: null, page: 1 }),
                count: deeds.total,
              }))}
            />
          </>
        }
      >
        <div className={styles.days}>
          {view.day && (
            <div>
              <ActionLink href={journalHref({ ...view, day: null, page: 1 })}>
                ← Tous les jours
              </ActionLink>
            </div>
          )}

          {journal.shown.length === 0 && <p className={styles.empty}>Aucun acte ici.</p>}

          {journal.shown.map((day) => (
            <DaySection
              key={day.day}
              day={day}
              entries={journal.entries.get(day.day) ?? []}
              names={names}
              cards={journal.cards}
              view={view}
            />
          ))}

          <div className={styles.paging}>
            {view.page > 1 && (
              <Button variant="secondary" href={journalHref({ ...view, page: view.page - 1 })}>
                {view.day ? 'Actes plus récents' : 'Jours plus récents'}
              </Button>
            )}
            {journal.more && (
              <Button variant="secondary" href={journalHref({ ...view, page: view.page + 1 })}>
                {view.day ? 'Actes plus anciens' : 'Jours plus anciens'}
              </Button>
            )}
          </div>
        </div>
      </ContentWithSidebar>
    </>
  )
}
