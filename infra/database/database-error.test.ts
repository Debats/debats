import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DatabaseError } from '../../domain/repositories/errors'
import { wrapsReported } from '../monitoring/reported'
import { Effect } from 'effect'

const captured = vi.hoisted(() => vi.fn())
vi.mock('@sentry/nextjs', () => ({ captureException: captured }))

import { databaseError } from './database-error'

const postgrestFailure = {
  code: '',
  details: 'TypeError: fetch failed',
  hint: '',
  message: 'TypeError: fetch failed',
}

describe('databaseError', () => {
  beforeEach(() => captured.mockClear())

  it('names what was being done, and nothing that changes from one failure to the next', () => {
    const failure = databaseError('Failed to fetch subject', postgrestFailure)

    expect(failure).toBeInstanceOf(DatabaseError)
    expect(failure.name).toBe('DatabaseError')
    expect(failure.message).toBe('Failed to fetch subject')
  })

  it('keeps the failure behind it', () => {
    expect(databaseError('Failed to fetch subject', postgrestFailure).cause).toBe(postgrestFailure)
  })

  it('reports once the error it returns, with the failure behind it as detail', () => {
    const failure = databaseError('Failed to fetch subject', postgrestFailure)

    expect(captured).toHaveBeenCalledTimes(1)
    expect(captured).toHaveBeenCalledWith(
      failure,
      expect.objectContaining({ extra: { cause: postgrestFailure } }),
    )
  })

  const issueOf = (context: string, error: unknown): unknown => {
    databaseError(context, error)
    return captured.mock.lastCall?.[1].fingerprint
  }

  it('files two failures of the same read for the same reason under one issue', () => {
    const again = { ...postgrestFailure, details: 'another request, another day' }

    expect(issueOf('Failed to fetch subject', again)).toEqual(
      issueOf('Failed to fetch subject', postgrestFailure),
    )
  })

  it('files two reads apart', () => {
    expect(issueOf('Failed to fetch themes', postgrestFailure)).not.toEqual(
      issueOf('Failed to fetch subject', postgrestFailure),
    )
  })

  it('files a failure the database names apart from one it does not: a column gone missing is not a network cut', () => {
    const missingColumn = { code: '42703', message: 'column subjects.foo does not exist' }

    expect(issueOf('Failed to fetch subject', missingColumn)).not.toEqual(
      issueOf('Failed to fetch subject', postgrestFailure),
    )
  })

  it('files two network failures apart when each comes with its own code', () => {
    const reset = Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' })
    const timedOut = Object.assign(new Error('connect ETIMEDOUT'), { code: 'ETIMEDOUT' })

    expect(issueOf('Transaction failed', reset)).not.toEqual(
      issueOf('Transaction failed', timedOut),
    )
  })

  it('files an Error by its kind when it carries no code', () => {
    expect(issueOf('Transaction failed', new TypeError('fetch failed'))).not.toEqual(
      issueOf('Transaction failed', new RangeError('out of range')),
    )
  })

  it.each([undefined, null, 'boom', 42])('files what says nothing of itself: %s', (error) => {
    expect(issueOf('Failed to fetch subject', error)).toEqual(
      issueOf('Failed to fetch subject', postgrestFailure),
    )
  })

  it('reports an Error behind it by its message, the Error itself being linked as the cause', () => {
    const behind = new Error('connection refused')

    const failure = databaseError('Transaction failed', behind)

    expect(failure.cause).toBe(behind)
    expect(captured).toHaveBeenCalledWith(
      failure,
      expect.objectContaining({ extra: { cause: 'connection refused' } }),
    )
  })

  it('reports what the caller knows of the read next to the failure behind it', () => {
    const failure = databaseError('Failed to find where the subject went', postgrestFailure, {
      slug: 'parcoursup',
    })

    expect(failure.message).toBe('Failed to find where the subject went')
    expect(captured).toHaveBeenCalledWith(
      failure,
      expect.objectContaining({ extra: { slug: 'parcoursup', cause: postgrestFailure } }),
    )
  })

  it('marks what it reported, so that the wrapper Effect throws around it is not reported again', async () => {
    const failure = databaseError('Failed to fetch subject', postgrestFailure)

    const thrown = await Effect.runPromise(Effect.fail(failure)).catch(
      (wrapper: unknown) => wrapper,
    )

    expect(wrapsReported(thrown)).toBe(true)
  })
})
