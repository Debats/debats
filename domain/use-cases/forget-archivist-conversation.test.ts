import { describe, expect, it } from 'vitest'
import { Either, Layer } from 'effect'
import { Archivist } from '../services/archivist'
import { fakeArchivist } from './agent-memory-test-helpers'
import { ADMIN } from './chantier-test-helpers'
import { runWith } from './command-test-helpers'
import { forgetArchivistConversationUseCase } from './forget-archivist-conversation'

const runAgainst = (archivist: Archivist) => runWith(Layer.succeed(Archivist, archivist))

describe('forgetArchivistConversationUseCase', () => {
  it('ends the conversation under way, so that the next message opens a new one', async () => {
    const { archivist, calls } = fakeArchivist({ current: 'sesn_archivist' })
    const result = await runAgainst(archivist)(
      forgetArchivistConversationUseCase({ contributor: ADMIN }),
    )

    expect(Either.isRight(result)).toBe(true)
    expect(calls.forgotten).toEqual(['sesn_archivist'])
  })

  it('has nothing to end when no conversation is under way', async () => {
    const { archivist, calls } = fakeArchivist()
    const result = await runAgainst(archivist)(
      forgetArchivistConversationUseCase({ contributor: ADMIN }),
    )

    expect(Either.isRight(result)).toBe(true)
    expect(calls.forgotten).toEqual([])
  })

  it('is for admins only', async () => {
    const { archivist, calls } = fakeArchivist({ current: 'sesn_archivist' })
    const result = await runAgainst(archivist)(
      forgetArchivistConversationUseCase({ contributor: { id: 'someone', reputation: 10 } }),
    )

    expect(Either.isLeft(result)).toBe(true)
    expect(calls.forgotten).toEqual([])
  })
})
