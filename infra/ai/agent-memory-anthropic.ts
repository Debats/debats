import Anthropic from '@anthropic-ai/sdk'
import * as Sentry from '@sentry/nextjs'
import { Effect } from 'effect'
import { AgentMemory, Memory } from '../../domain/services/agent-memory'
import { AgentUnavailable } from '../../domain/services/chantier-agent'

export const MEMORY_NOT_CONFIGURED =
  'La mémoire de l’agent n’est pas configurée : CHANTIER_MEMORY_STORE_ID manque.'
export const MEMORY_UNREACHABLE =
  'La mémoire de l’agent ne répond pas pour le moment. Réessayez dans un instant.'

/**
 * The memory of the agent as a Managed Agents memory store, which the
 * chantiers mount read-only and the archivist for writing. A memory takes
 * the place of the one at its path:
 * written once already, by a keep the site could not record, it is written
 * again rather than refused.
 */
export function createAgentMemory(memoryStoreId: string | null): AgentMemory {
  if (!memoryStoreId) {
    const notConfigured = Effect.fail(new AgentUnavailable(MEMORY_NOT_CONFIGURED))
    return { remember: () => notConfigured, recall: () => notConfigured }
  }
  const memories = new Anthropic().beta.memoryStores.memories

  const idAt = async (path: string): Promise<string | null> => {
    const folder = path.slice(0, path.lastIndexOf('/') + 1)
    for await (const item of memories.list(memoryStoreId, { path_prefix: folder, depth: 1 })) {
      if (item.type === 'memory' && item.path === path) return item.id
    }
    return null
  }

  const written = async ({ path, content }: Memory) => {
    const id = await idAt(path)
    return id
      ? memories.update(id, { memory_store_id: memoryStoreId, content })
      : memories.create(memoryStoreId, { path, content })
  }

  const everyMemory = async (): Promise<Memory[]> => {
    const all: Memory[] = []
    for await (const item of memories.list(memoryStoreId, { path_prefix: '/', view: 'full' })) {
      if (item.type === 'memory') all.push({ path: item.path, content: item.content ?? '' })
    }
    return all
  }

  return {
    remember: (memory) => Effect.asVoid(reached(() => written(memory))),
    recall: () => reached(everyMemory),
  }
}

const reached = <A>(run: () => Promise<A>) =>
  Effect.tryPromise({
    try: run,
    catch: (error) => {
      Sentry.captureException(error, { tags: { feature: 'chantier' } })
      return new AgentUnavailable(MEMORY_UNREACHABLE, error)
    },
  })
