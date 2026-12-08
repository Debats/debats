import { Metadata } from 'next'
import { Effect } from 'effect'
import { countActs, deedsByObject } from '../../domain/read-models/activity-catalog'
import {
  activityHref,
  dailySeries,
  parseActivityView,
  periodPhrase,
  periodStart,
} from '../../domain/read-models/activity-period'
import { EVERYONE, OTHERS } from '../../domain/read-models/activity-who'
import { draftCohort } from '../../domain/read-models/activity-pulse'
import { countActive, rosterOf } from '../../domain/read-models/contributor-roster'
import { dayKey } from '../../domain/value-objects/day'
import { loadActivityPulse } from '../../infra/queries/activity-pulse'
import ContentWithSidebar from '../../components/layout/ContentWithSidebar'
import HeroStats from '../../components/layout/HeroStats'
import PageHero from '../../components/layout/PageHero'
import { plural } from '../../lib/plural'
import BusiestSubjects from './BusiestSubjects'
import ContributorsCard from './ContributorsCard'
import DraftBacklogCard from './DraftBacklogCard'
import ReviewCard from './ReviewCard'
import StatementsByDay from './StatementsByDay'
import DeedsTable from './components/DeedsTable'
import PeriodSwitch from './components/PeriodSwitch'
import WhoSwitch from './components/WhoSwitch'
import { requireAdmin } from './require-admin'
import styles from './activity.module.css'

export const metadata: Metadata = {
  title: 'Activité',
  robots: { index: false, follow: false },
}

interface Props {
  searchParams: Promise<{ periode?: string; qui?: string }>
}

const countOf = (tallies: readonly { type: string; count: number }[], type: string): number =>
  tallies.find((tally) => tally.type === type)?.count ?? 0

/** The home of the admin space: what was done over a period, by whom, and what waits */
export default async function AdminActivityPage({ searchParams }: Props) {
  const reader = await requireAdmin()

  const { period, withoutMe } = parseActivityView(await searchParams)
  const today = new Date()
  const from = periodStart(period, today)
  const pulse = await Effect.runPromise(
    loadActivityPulse({ from, exceptActorId: withoutMe ? reader.id : null }),
  )

  const last = dayKey(today)
  // The whole history starts on the day of its first act; an empty journal starts today
  const first = from ?? pulse.firstDay ?? last
  const series = dailySeries(pulse.statementsByDay, first, last)
  const who = withoutMe ? OTHERS : EVERYONE
  const roster = rosterOf(
    withoutMe ? pulse.accounts.filter(({ id }) => id !== reader.id) : pulse.accounts,
    { counts: pulse.actorCounts, lastActs: [], dayCounts: [] },
    { first, last },
  )
  const acts = countActs(pulse.tallies)
  const published = countOf(pulse.tallies, 'StatementAdded')
  const active = countActive(roster)
  const deeds = deedsByObject(pulse.tallies)

  return (
    <>
      <PageHero
        title="Activité"
        intro="Qui a fait quoi sur le site, et où ça attend."
        aside={
          <HeroStats
            stats={[
              { value: acts, label: plural(acts, 'acte', 'actes') },
              {
                value: published,
                label: plural(
                  published,
                  'prise de position publiée',
                  'prises de position publiées',
                ),
              },
              {
                value: active,
                label: `${plural(active, 'compte actif', 'comptes actifs')} sur ${roster.length}`,
              },
              {
                value: pulse.backlog.waiting,
                label: plural(pulse.backlog.waiting, 'brouillon à relire', 'brouillons à relire'),
              },
            ]}
          />
        }
      >
        <div className={styles.switches}>
          <PeriodSwitch
            period={period}
            hrefOf={(each) => activityHref({ period: each, withoutMe })}
          />
          <WhoSwitch
            withoutMe={withoutMe}
            hrefOf={(each) => activityHref({ period, withoutMe: each })}
          />
        </div>
      </PageHero>

      <ContentWithSidebar
        topMargin
        hideLatestStatements
        aside={
          <>
            <DraftBacklogCard
              backlog={pulse.backlog}
              cohort={draftCohort(pulse.proposed)}
              periodPhrase={periodPhrase(period)}
            />
            <ContributorsCard rows={roster} period={period} />
            <ReviewCard
              confirmations={countOf(pulse.tallies, 'Confirmed')}
              flags={countOf(pulse.tallies, 'Flagged')}
              invitations={pulse.invitations.length}
              period={period}
              who={who}
            />
          </>
        }
      >
        <div className={styles.blocks}>
          <StatementsByDay series={series} who={who} />
          <section className={styles.card}>
            <h2 className={styles.title}>Ce qui a été fait</h2>
            {deeds.length === 0 ? (
              <p className={styles.empty}>Aucun acte sur la période.</p>
            ) : (
              <DeedsTable rows={deeds} within={{ who }} />
            )}
          </section>
          <BusiestSubjects subjects={pulse.subjects} />
        </div>
      </ContentWithSidebar>
    </>
  )
}
