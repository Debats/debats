import { describe, expect, it } from 'vitest'
import { Effect } from 'effect'
import { dropReportedTwice, markReported, wrapsReported } from './reported'

const thrownBy = (effect: Effect.Effect<unknown, unknown>): Promise<unknown> =>
  Effect.runPromise(effect).then(
    () => {
      throw new Error('The effect was expected to fail')
    },
    (thrown: unknown) => thrown,
  )

describe('wrapsReported', () => {
  it('knows the wrapper Effect throws around a failure already reported', async () => {
    const failure = markReported(new Error('Failed to fetch subject'))

    expect(wrapsReported(await thrownBy(Effect.fail(failure)))).toBe(true)
  })

  it('lets through the wrapper of a failure nobody reported', async () => {
    const failure = new Error('Failed to fetch subject')

    expect(wrapsReported(await thrownBy(Effect.fail(failure)))).toBe(false)
  })

  it('lets through the reported failure itself: only its wrapper is a second report', () => {
    expect(wrapsReported(markReported(new Error('Failed to fetch subject')))).toBe(false)
  })

  it('lets through a wrapper that also carries a failure nobody reported', async () => {
    const reported = markReported(new Error('Failed to fetch subject'))
    const both = Effect.all([Effect.fail(reported), Effect.fail(new Error('unseen'))], {
      concurrency: 'unbounded',
    })

    expect(wrapsReported(await thrownBy(both))).toBe(false)
  })

  it('lets through a wrapper that also carries a defect', async () => {
    const reported = markReported(new Error('Failed to fetch subject'))
    const both = Effect.all([Effect.fail(reported), Effect.die(new Error('a bug'))], {
      concurrency: 'unbounded',
    })

    expect(wrapsReported(await thrownBy(both))).toBe(false)
  })

  it('lets through the wrapper of a defect', async () => {
    expect(wrapsReported(await thrownBy(Effect.die(new Error('a bug'))))).toBe(false)
  })

  it.each([undefined, null, 'boom', 42, {}, new Error('boom')])(
    'lets through what is no wrapper at all: %s',
    (thrown) => {
      expect(wrapsReported(thrown)).toBe(false)
    },
  )
})

describe('markReported', () => {
  it('gives back the failure it marks, with nothing more to enumerate', () => {
    const failure = new Error('Failed to fetch subject')

    expect(markReported(failure)).toBe(failure)
    expect(Object.keys(failure)).toEqual([])
  })
})

describe('dropReportedTwice', () => {
  const event = { message: 'an event' }

  it('drops the event of a wrapper around a failure already reported', async () => {
    const failure = markReported(new Error('Failed to fetch subject'))
    const hint = { originalException: await thrownBy(Effect.fail(failure)) }

    expect(dropReportedTwice(event, hint)).toBeNull()
  })

  it('keeps the first report of a failure', () => {
    const hint = { originalException: markReported(new Error('Failed to fetch subject')) }

    expect(dropReportedTwice(event, hint)).toBe(event)
  })

  it('keeps an event that comes with no exception', () => {
    expect(dropReportedTwice(event, {})).toBe(event)
  })
})
