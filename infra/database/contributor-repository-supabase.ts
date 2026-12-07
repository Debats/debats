import { Effect } from 'effect'
import { SupabaseClient } from '@supabase/supabase-js'
import { ContributorRepository } from '../../domain/repositories/contributor-repository'
import { databaseError } from './database-error'

export function createContributorRepository(supabase: SupabaseClient): ContributorRepository {
  return {
    findById: (id: string) =>
      Effect.tryPromise({
        try: async () => {
          const { data, error } = await supabase
            .from('contributors')
            .select('id, reputation')
            .eq('id', id)
            .maybeSingle()

          if (error) throw error
          return data
            ? { id: data.id as string, reputation: (data.reputation as number) ?? 0 }
            : null
        },
        catch: (error) => databaseError('Failed to find contributor', error),
      }),

    ensureExists: (id: string) =>
      Effect.tryPromise({
        try: async () => {
          const { error } = await supabase
            .from('contributors')
            .upsert({ id, reputation: 0 }, { onConflict: 'id', ignoreDuplicates: true })

          if (error) throw error
        },
        catch: (error) => databaseError('Failed to ensure contributor exists', error),
      }),

    existsByEmail: (email: string) =>
      Effect.tryPromise({
        try: async () => {
          const { data } = await supabase.rpc('get_user_id_by_email', { target_email: email })
          return data !== null
        },
        catch: (error) => databaseError('Failed to check if email exists', error),
      }),
  }
}
