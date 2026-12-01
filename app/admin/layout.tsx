import { Effect } from 'effect'
import {
  ADMIN_CONTRIBUTORS_HREF,
  ADMIN_HREF,
  ADMIN_JOURNAL_HREF,
  FLAGS_HREF,
} from '../../domain/read-models/hrefs'
import { DRAFTS_PATH } from '../../domain/read-models/drafts-view'
import { countOpenChantiers, countWaitingDrafts } from '../../infra/queries/draft-backlog'
import { countFlaggedEntities } from '../../infra/queries/flag-queue'
import { createAdminSupabaseClient } from '../../infra/supabase/admin'
import { getAdminContributor } from '../actions/admin-guard'
import { CHANTIERS_PATH } from './chantiers/hrefs'
import AdminNav from './components/AdminNav'

/**
 * The frame of the admin space: its pages under one bar, with what waits on
 * each. Whoever may not administer gets the page alone, which refuses her
 * itself: a layout is not rendered again from one page to the next, so it
 * guards nothing.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const contributor = await getAdminContributor()
  if (!contributor) return children

  const waiting = await Effect.runPromise(
    Effect.all(
      {
        drafts: countWaitingDrafts(),
        chantiers: countOpenChantiers(),
        flags: countFlaggedEntities(createAdminSupabaseClient()),
      },
      { concurrency: 'unbounded' },
    ),
  )

  return (
    <>
      <AdminNav
        items={[
          { label: 'Activité', href: ADMIN_HREF, exact: true },
          { label: 'Journal', href: ADMIN_JOURNAL_HREF },
          { label: 'Contributeur·rices', href: ADMIN_CONTRIBUTORS_HREF },
          { label: 'Brouillons', href: DRAFTS_PATH, count: waiting.drafts },
          { label: 'Chantiers', href: CHANTIERS_PATH, count: waiting.chantiers },
          { label: 'Signalements', href: FLAGS_HREF, count: waiting.flags },
        ]}
      />
      {children}
    </>
  )
}
