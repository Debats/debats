import { describe, expect, it } from 'vitest'
import { Either, Layer } from 'effect'
import { AgentMemory } from '../services/agent-memory'
import { AgentUnavailable } from '../services/chantier-agent'
import { Effect } from 'effect'
import { fakeMemory } from './agent-memory-test-helpers'
import { ADMIN } from './chantier-test-helpers'
import { runWith } from './command-test-helpers'
import { readAgentMemoryUseCase } from './read-agent-memory'

const lesson = (path: string) => ({ path, content: `# ${path}` })

describe('readAgentMemoryUseCase', () => {
  it('gives every memory, in the order of their paths', async () => {
    const { memory } = fakeMemory({
      held: [lesson('/lecons/sources.md'), lesson('/lecons/citations.md'), lesson('/notes.md')],
    })
    const result = await runWith(Layer.succeed(AgentMemory, memory))(
      readAgentMemoryUseCase({ contributor: ADMIN }),
    )

    expect(result).toEqual(
      Either.right([
        lesson('/lecons/citations.md'),
        lesson('/lecons/sources.md'),
        lesson('/notes.md'),
      ]),
    )
  })

  it('says why when the memory cannot be read', async () => {
    const memory: AgentMemory = {
      remember: () => Effect.void,
      recall: () => Effect.fail(new AgentUnavailable('La mémoire ne répond pas.')),
    }
    const result = await runWith(Layer.succeed(AgentMemory, memory))(
      readAgentMemoryUseCase({ contributor: ADMIN }),
    )

    expect(result).toEqual(Either.left('La mémoire ne répond pas.'))
  })

  it('is for admins only', async () => {
    const { memory } = fakeMemory({ held: [lesson('/lecons/sources.md')] })
    const result = await runWith(Layer.succeed(AgentMemory, memory))(
      readAgentMemoryUseCase({ contributor: { id: 'someone', reputation: 10 } }),
    )

    expect(Either.isLeft(result)).toBe(true)
  })
})
