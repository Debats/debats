import { notFound, redirect } from 'next/navigation'
import { Effect } from 'effect'
import { SupabaseClient } from '@supabase/supabase-js'
import { Position } from '../../domain/entities/position'
import { positionHref } from '../../domain/read-models/hrefs'
import { createPositionRepository } from '../../infra/database/position-repository-supabase'
import { findFormerPosition } from '../../infra/queries/former-position'
import { Database } from '../../types/database.types'

/**
 * The position a page is about, or no return at all. When the one that had
 * this slug left for another subject, the visitor is sent there; not for
 * good, since a position may come back, and two permanent redirections a
 * browser remembers would chase each other.
 */
export async function positionAt(
  supabase: SupabaseClient<Database>,
  subjectId: string,
  slug: string,
): Promise<Position> {
  const position = await Effect.runPromise(
    createPositionRepository(supabase).findBySubjectAndSlug(subjectId, slug),
  )
  if (position) return position

  const now = await Effect.runPromise(findFormerPosition(supabase, subjectId, slug))
  if (now) redirect(positionHref(now.subjectSlug, now.slug))
  notFound()
}
