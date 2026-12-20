import { describe, expect, it } from 'vitest'
import { Effect, Either, Layer } from 'effect'
import { Archivist } from '../services/archivist'
import { BUDGET_REACHED, BudgetReached } from '../services/chantier-agent'
import { fakeArchivist } from './agent-memory-test-helpers'
import { ADMIN } from './chantier-test-helpers'
import { runWith } from './command-test-helpers'
import { tellArchivistUseCase } from './tell-archivist'

const runAgainst = (archivist: Archivist) => runWith(Layer.succeed(Archivist, archivist))

describe('tellArchivistUseCase', () => {
  it('opens a conversation on the first message when none is under way', async () => {
    const { archivist, calls } = fakeArchivist()
    const result = await runAgainst(archivist)(
      tellArchivistUseCase({ contributor: ADMIN, text: '  Relis les leçons sur les sources.  ' }),
    )

    expect(Either.isRight(result)).toBe(true)
    expect(calls.opened).toEqual(['Relis les leçons sur les sources.'])
    expect(calls.told).toEqual([])
  })

  it('carries on the conversation under way', async () => {
    const { archivist, calls } = fakeArchivist({ current: 'sesn_archivist' })
    await runAgainst(archivist)(
      tellArchivistUseCase({ contributor: ADMIN, text: 'Garde plutôt la seconde.' }),
    )

    expect(calls.opened).toEqual([])
    expect(calls.told).toEqual([{ sessionId: 'sesn_archivist', text: 'Garde plutôt la seconde.' }])
  })

  it('refuses an empty message', async () => {
    const { archivist, calls } = fakeArchivist({ current: 'sesn_archivist' })
    const result = await runAgainst(archivist)(
      tellArchivistUseCase({ contributor: ADMIN, text: '   ' }),
    )

    expect(Either.isLeft(result)).toBe(true)
    expect(calls.told).toEqual([])
  })

  it('says so when the conversation met its cap', async () => {
    const { archivist } = fakeArchivist({
      current: 'sesn_archivist',
      tell: Effect.fail(new BudgetReached()),
    })
    const result = await runAgainst(archivist)(
      tellArchivistUseCase({ contributor: ADMIN, text: 'Encore une chose.' }),
    )

    expect(result).toEqual(Either.left(BUDGET_REACHED))
  })

  it('is for admins only', async () => {
    const { archivist, calls } = fakeArchivist()
    const result = await runAgainst(archivist)(
      tellArchivistUseCase({ contributor: { id: 'someone', reputation: 10 }, text: 'Bonjour' }),
    )

    expect(Either.isLeft(result)).toBe(true)
    expect(calls.opened).toEqual([])
  })
})
