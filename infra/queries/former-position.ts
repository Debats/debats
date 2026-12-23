import { Effect } from 'effect'
import { SupabaseClient } from '@supabase/supabase-js'
import { DatabaseError } from '../../domain/repositories/errors'
import { databaseError } from '../database/database-error'
import { Database } from '../../types/database.types'

/** Where a position answers: its slug under its subject's */
export interface PositionAddress {
  subjectSlug: string
  slug: string
}

/**
 * Where the position that had this slug on the subject now answers, once it
 * left for another one. Null when none did, or when it is gone since.
 */
export function findFormerPosition(
  supabase: SupabaseClient<Database>,
  subjectId: string,
  slug: string,
): Effect.Effect<PositionAddress | null, DatabaseError> {
  return Effect.tryPromise({
    try: async () => {
      const { data, error } = await supabase
        .from('position_former_addresses')
        .select('positions!inner(slug, subjects!inner(slug))')
        .eq('subject_id', subjectId)
        .eq('slug', slug)
        .is('positions.deleted_at', null)
        .is('positions.subjects.deleted_at', null)
        .maybeSingle()
      if (error) throw error
      return data && { subjectSlug: data.positions.subjects.slug, slug: data.positions.slug }
    },
    catch: (error) =>
      databaseError('Failed to find where the position went', error, { subjectId, slug }),
  })
}
