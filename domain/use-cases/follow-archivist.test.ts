import { describe, expect, it } from 'vitest'
import { Either, Layer } from 'effect'
import { Archivist } from '../services/archivist'
import { fakeArchivist, quietNews } from './agent-memory-test-helpers'
import { ADMIN } from './chantier-test-helpers'
import { runWith } from './command-test-helpers'
import { followArchivistUseCase } from './follow-archivist'

const runAgainst = (archivist: Archivist) => runWith(Layer.succeed(Archivist, archivist))

describe('followArchivistUseCase', () => {
  it('has no conversation to show when none is under way', async () => {
    const { archivist } = fakeArchivist()
    const result = await runAgainst(archivist)(followArchivistUseCase({ contributor: ADMIN }))

    expect(result).toEqual(Either.right(null))
  })

  it('shows what was said in the conversation under way, and where the archivist stands', async () => {
    const said = [
      {
        eventId: 'evt_1',
        role: 'person' as const,
        text: 'Fusionne les deux leçons sur les sources.',
      },
      { eventId: 'evt_2', role: 'agent' as const, text: 'C’est fait.' },
    ]
    const { archivist } = fakeArchivist({
      current: 'sesn_archivist',
      news: quietNews({ status: 'working', messages: said }),
    })
    const result = await runAgainst(archivist)(followArchivistUseCase({ contributor: ADMIN }))

    expect(result).toEqual(Either.right({ status: 'working', messages: said }))
  })

  it('says the archivist is at work on a message it has not answered yet, though the session has not started on it', async () => {
    const said = [{ eventId: 'evt_1', role: 'person' as const, text: 'Relis tout.' }]
    const { archivist } = fakeArchivist({
      current: 'sesn_archivist',
      news: quietNews({ status: 'waiting', messages: said }),
    })
    const result = await runAgainst(archivist)(followArchivistUseCase({ contributor: ADMIN }))

    expect(result).toEqual(Either.right({ status: 'working', messages: said }))
  })

  it('is for admins only', async () => {
    const { archivist } = fakeArchivist({ current: 'sesn_archivist' })
    const result = await runAgainst(archivist)(
      followArchivistUseCase({ contributor: { id: 'someone', reputation: 10 } }),
    )

    expect(Either.isLeft(result)).toBe(true)
  })
})
