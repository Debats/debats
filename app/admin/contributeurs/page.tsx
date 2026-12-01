import { Metadata } from 'next'
import { Effect } from 'effect'
import { deedsByObject } from '../../../domain/read-models/activity-catalog'
import {
  parseActivityPeriod,
  periodPhrase,
  periodStart,
} from '../../../domain/read-models/activity-period'
import {
  ContributorsParams,
  contributorsHref,
  countActive,
  pendingInvitations,
} from '../../../domain/read-models/contributor-roster'
import { INVITE_HREF } from '../../../domain/read-models/hrefs'
import { dayKey, dayNamed } from '../../../domain/value-objects/day'
import { loadContributorsPage } from '../../../infra/queries/contributors-page'
import ContentWithSidebar from '../../../components/layout/ContentWithSidebar'
import PageHero from '../../../components/layout/PageHero'
import Button from '../../../components/ui/Button'
import { counted } from '../../../lib/count'
import { formatShortDate } from '../../../lib/format-date'
import { plural } from '../../../lib/plural'
import PeriodSwitch from '../components/PeriodSwitch'
import { requireAdmin } from '../require-admin'
import ContributorPanel from './ContributorPanel'
import PendingInvitations from './PendingInvitations'
import RosterTable from './RosterTable'
import styles from '../activity.module.css'

export const metadata: Metadata = {
  title: 'Contributeur·rices',
  robots: { index: false, follow: false },
}

interface Props {
  searchParams: Promise<ContributorsParams>
}

/** The contributors of the site: every account, what it did over a period, and who was invited */
export default async function AdminContributorsPage({ searchParams }: Props) {
  await requireAdmin()

  const params = await searchParams
  const period = parseActivityPeriod(params.periode)
  const today = new Date()
  const page = await Effect.runPromise(
    loadContributorsPage({
      from: periodStart(period, today),
      last: dayKey(today),
      chosenId: params.qui ?? null,
    }),
  )

  const names = new Map(page.accounts.map(({ id, name }) => [id, name]))
  const invitations = pendingInvitations(page.invitations, names, today)
  const accounts = page.roster.length
  const active = countActive(page.roster)

  return (
    <>
      <PageHero
        title="Contributeur·rices"
        intro={`${counted(accounts)} ${plural(accounts, 'compte', 'comptes')}, ${counted(active)} ${plural(active, 'actif', 'actifs')} ${periodPhrase(period)}, ${counted(invitations.length)} ${plural(invitations.length, 'invitation', 'invitations')} sans réponse.`}
        actions={<Button href={INVITE_HREF}>Inviter quelqu’un</Button>}
      >
        <PeriodSwitch
          period={period}
          hrefOf={(each) => contributorsHref({ period: each, actorId: page.chosen?.id })}
        />
      </PageHero>

      <ContentWithSidebar
        topMargin
        hideLatestStatements
        aside={
          page.chosen && (
            <ContributorPanel
              contributor={page.chosen}
              deeds={deedsByObject(page.tallies)}
              periodPhrase={periodPhrase(period)}
            />
          )
        }
      >
        <div className={styles.blocks}>
          <section className={styles.card}>
            <RosterTable
              rows={page.roster}
              chosenId={page.chosen?.id ?? null}
              period={period}
              journalSince={page.firstDay && formatShortDate(dayNamed(page.firstDay))}
              today={today}
            />
          </section>
          <PendingInvitations invitations={invitations} />
        </div>
      </ContentWithSidebar>
    </>
  )
}
