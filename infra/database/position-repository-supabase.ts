import { Effect } from 'effect'
import { SupabaseClient } from '@supabase/supabase-js'
import { Position, PositionId, PositionSlug, PositionTitle } from '../../domain/entities/position'
import { databaseError } from './database-error'
import { PositionRepository } from '../../domain/repositories/position-repository'

function mapRow(data: Record<string, unknown>): Position {
  return Position.make({
    id: PositionId.make(data.id as string),
    title: PositionTitle.make(data.title as string),
    slug: PositionSlug.make(data.slug as string),
    description: data.description as string,
    subjectId: data.subject_id as string,
    createdBy: (data.created_by as string) ?? undefined,
    createdAt: new Date(data.created_at as string),
    updatedAt: new Date(data.updated_at as string),
  })
}

export function createPositionRepository(supabase: SupabaseClient): PositionRepository {
  return {
    findById: (id: string) =>
      Effect.tryPromise({
        try: async () => {
          const { data, error } = await supabase
            .from('positions')
            .select('*')
            .eq('id', id)
            .is('deleted_at', null)
            .single()

          if (error) {
            if (error.code === 'PGRST116') return null
            throw error
          }

          return mapRow(data)
        },
        catch: (error) => databaseError('Failed to fetch position', error),
      }),

    findBySubjectAndSlug: (subjectId: string, slug: string) =>
      Effect.tryPromise({
        try: async () => {
          const { data, error } = await supabase
            .from('positions')
            .select('*')
            .eq('subject_id', subjectId)
            .eq('slug', slug)
            .is('deleted_at', null)
            .maybeSingle()

          if (error) throw error
          if (!data) return null

          return mapRow(data)
        },
        catch: (error) => databaseError('Failed to fetch position by slug', error),
      }),

    findBySubjectId: (subjectId: string) =>
      Effect.tryPromise({
        try: async () => {
          const { data, error } = await supabase
            .from('positions')
            .select('*')
            .eq('subject_id', subjectId)
            .is('deleted_at', null)
            .order('title')

          if (error) throw error
          return data.map(mapRow)
        },
        catch: (error) => databaseError('Failed to fetch positions', error),
      }),
  }
}
