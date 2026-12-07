import * as Sentry from '@sentry/nextjs'
import { DatabaseError } from '../../domain/repositories/errors'
import { markReported } from '../monitoring/reported'

export function databaseError(
  context: string,
  error: unknown,
  details: Record<string, unknown> = {},
): DatabaseError {
  const failure = new DatabaseError(context, error)
  Sentry.captureException(failure, {
    fingerprint: ['DatabaseError', context, kindOf(error)],
    extra: { ...details, cause: detailOf(error) },
  })
  return markReported(failure)
}

const UNNAMED = 'unnamed'

function kindOf(error: unknown): string {
  if (typeof error !== 'object' || error === null) return UNNAMED

  const { code, name } = error as { code?: unknown; name?: unknown }
  if (typeof code === 'string' && code !== '') return code
  return error instanceof Error && typeof name === 'string' ? name : UNNAMED
}

const detailOf = (error: unknown): unknown => (error instanceof Error ? error.message : error)
