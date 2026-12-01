import { notFound } from 'next/navigation'
import { getAdminContributor } from '../actions/admin-guard'

/**
 * The contributor who administers the site, or a page that does not exist:
 * the activity of contribution is shown to nobody else, and does not say it
 * is there.
 */
export async function requireAdmin() {
  const contributor = await getAdminContributor()
  if (!contributor) notFound()
  return contributor
}
