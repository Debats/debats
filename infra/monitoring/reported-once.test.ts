import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import * as Sentry from '@sentry/nextjs'
import { Effect } from 'effect'
import { databaseError } from '../database/database-error'
import { serverOptions } from './sentry-options'

const sent: Sentry.Event[] = []

type Transport = ReturnType<NonNullable<Sentry.NodeOptions['transport']>>

const recordingTransport = (): Transport => ({
  send: async (envelope) => {
    for (const [header, payload] of envelope[1]) {
      if (header.type === 'event') sent.push(payload as Sentry.Event)
    }
    return {}
  },
  flush: async () => true,
})

const titleOf = (event: Sentry.Event): string => {
  const exception = event.exception?.values?.at(-1)
  return `${exception?.type}: ${exception?.value}`
}

const thrownBy = (effect: Effect.Effect<unknown, unknown>): Promise<unknown> =>
  Effect.runPromise(effect).catch((thrown: unknown) => thrown)

describe('a database failure met by a page', () => {
  beforeAll(() => {
    Sentry.init({
      ...serverOptions,
      dsn: 'https://public@monitoring.invalid/1',
      tracesSampleRate: 0,
      defaultIntegrations: false,
      integrations: [Sentry.linkedErrorsIntegration()],
      transport: recordingTransport,
    })
  })

  beforeEach(() => {
    sent.length = 0
  })

  it('is one event, named after what was being done', async () => {
    const failure = databaseError('Failed to fetch subject', { message: 'fetch failed' })

    Sentry.captureException(await thrownBy(Effect.fail(failure)))
    await Sentry.flush()

    expect(sent.map(titleOf)).toEqual(['DatabaseError: Failed to fetch subject'])
  })

  it('is still one event when the command throws the failure itself', async () => {
    const failure = databaseError('Failed to fetch subject', { message: 'fetch failed' })

    Sentry.captureException(failure)
    await Sentry.flush()

    expect(sent.map(titleOf)).toEqual(['DatabaseError: Failed to fetch subject'])
  })

  it('carries what changes from one failure to the next out of its title', async () => {
    databaseError('Failed to fetch subject', { ray_id: 'a5f1c7794e329f05' }, { slug: 'smic' })
    await Sentry.flush()

    expect(sent[0].extra).toEqual({ slug: 'smic', cause: { ray_id: 'a5f1c7794e329f05' } })
  })

  it('shows the Error behind it as the cause of the event', async () => {
    databaseError('Transaction failed', new TypeError('fetch failed'))
    await Sentry.flush()

    const chain = sent[0].exception?.values?.map(({ type, value }) => `${type}: ${value}`)
    expect(chain).toEqual(['TypeError: fetch failed', 'DatabaseError: Transaction failed'])
  })

  it('leaves a failure nobody reported to the page that meets it', async () => {
    Sentry.captureException(await thrownBy(Effect.fail(new Error('unseen'))))
    await Sentry.flush()

    expect(sent).toHaveLength(1)
  })
})
