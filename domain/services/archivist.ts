import { Context, Effect } from 'effect'
import { AgentNews, AgentUnavailable, BudgetReached } from './chantier-agent'

/**
 * The agent a person talks to about the memory of the chantiers: the only
 * one that writes it, and one that never reaches the web, so a page read on
 * a chantier cannot slip into what every chantier reads. A conversation is
 * one session, the last one opened; the site keeps nothing of it.
 */
export interface Archivist {
  /** The session of the conversation under way, or null when none is */
  current(): Effect.Effect<{ sessionId: string } | null, AgentUnavailable>
  /** Opens a conversation on the person's first message */
  open(text: string): Effect.Effect<{ sessionId: string }, AgentUnavailable>
  tell(sessionId: string, text: string): Effect.Effect<void, AgentUnavailable | BudgetReached>
  /** Everything said in the conversation, and where the archivist stands */
  news(sessionId: string): Effect.Effect<AgentNews, AgentUnavailable>
  /** Ends the conversation and erases it where it ran */
  forget(sessionId: string): Effect.Effect<void, AgentUnavailable>
}

export const Archivist = Context.GenericTag<Archivist>('Archivist')
