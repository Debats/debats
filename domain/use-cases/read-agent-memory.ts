import { Effect, pipe } from 'effect'
import { AgentMemory } from '../services/agent-memory'
import { allowedTo } from './preconditions'
import { ContributorIdentity } from './types'

const memory = Effect.serviceFunctions(AgentMemory)

/** What the agent of every chantier reads at the start of a session, as a person reviews it */
export function readAgentMemoryUseCase(params: { contributor: ContributorIdentity | null }) {
  return pipe(
    allowedTo(params.contributor, 'admin', 'lire la mémoire de l’agent'),
    Effect.flatMap(() => memory.recall()),
    Effect.map((memories) => [...memories].sort((a, b) => a.path.localeCompare(b.path))),
  )
}
