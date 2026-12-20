import { Context, Effect } from 'effect'
import { AgentUnavailable } from './chantier-agent'

/** A text the agent finds in its memory, at a path of its own */
export type Memory = {
  path: string
  content: string
}

/**
 * The memory the agent of every chantier reads at the start of a session.
 * The agent cannot write it: only a person, through the site, by keeping
 * what it proposed.
 */
export interface AgentMemory {
  /** Writes the memory at its path, in the place of any memory already there */
  remember(memory: Memory): Effect.Effect<void, AgentUnavailable>
  /** Every memory, whatever wrote it */
  recall(): Effect.Effect<Memory[], AgentUnavailable>
}

export const AgentMemory = Context.GenericTag<AgentMemory>('AgentMemory')
