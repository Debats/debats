import { Effect } from 'effect'
import { SupabaseClient } from '@supabase/supabase-js'
import { databaseError } from './database-error'
import { ReputationRepository } from '../../domain/repositories/reputation-repository'
import {
  type ReputationEvent,
  type RelatedEntityType,
} from '../../domain/entities/reputation-event'

export function createReputationRepository(supabase: SupabaseClient): ReputationRepository {
  return {
    getReputation: (contributorId: string) =>
      Effect.tryPromise({
        try: async () => {
          const { data, error } = await supabase
            .from('contributors')
            .select('reputation')
            .eq('id', contributorId)
            .single()

          if (error) throw error
          return data.reputation
        },
        catch: (error) => databaseError('Failed to get reputation', error),
      }),

    getHistory: (contributorId: string) =>
      Effect.tryPromise({
        try: async () => {
          const { data, error } = await supabase
            .from('reputation_events')
            .select('*')
            .eq('contributor_id', contributorId)
            .order('created_at', { ascending: false })

          if (error) throw error

          return data.map(
            (row): ReputationEvent => ({
              id: row.id,
              contributorId: row.contributor_id,
              action: row.action,
              amount: row.amount,
              relatedEntityType: (row.related_entity_type as RelatedEntityType) ?? undefined,
              relatedEntityId: row.related_entity_id ?? undefined,
              createdAt: new Date(row.created_at),
            }),
          )
        },
        catch: (error) => databaseError('Failed to get reputation history', error),
      }),
  }
}
