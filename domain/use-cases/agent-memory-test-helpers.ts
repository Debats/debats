import { Effect } from 'effect'
import { AgentMemory, Memory } from '../services/agent-memory'
import { Archivist } from '../services/archivist'
import { AgentNews, AgentUnavailable, BudgetReached } from '../services/chantier-agent'

/** A memory that holds what the test gives it, and keeps what is written to it */
export function fakeMemory(
  behaviour: { held?: Memory[]; remember?: Effect.Effect<void, AgentUnavailable> } = {},
) {
  const remembered: Memory[] = []
  const memory: AgentMemory = {
    remember: (written) =>
      Effect.flatMap(behaviour.remember ?? Effect.void, () =>
        Effect.sync(() => {
          remembered.push(written)
        }),
      ),
    recall: () => Effect.succeed(behaviour.held ?? []),
  }
  return { memory, remembered }
}

export const quietNews = (overrides: Partial<AgentNews> = {}): AgentNews => ({
  status: 'waiting',
  messages: [],
  until: null,
  budget: null,
  contextTokens: null,
  ...overrides,
})

/** An archivist that answers what the test says, and remembers what it was asked */
export function fakeArchivist(
  behaviour: {
    current?: string | null
    news?: AgentNews
    tell?: Effect.Effect<void, AgentUnavailable | BudgetReached>
    unreachable?: AgentUnavailable
  } = {},
) {
  const calls = {
    opened: [] as string[],
    told: [] as { sessionId: string; text: string }[],
    forgotten: [] as string[],
  }
  const reached = <A>(answer: () => A) =>
    behaviour.unreachable ? Effect.fail(behaviour.unreachable) : Effect.sync(answer)
  const current = behaviour.current ?? null
  const archivist: Archivist = {
    current: () => reached(() => (current ? { sessionId: current } : null)),
    open: (text) =>
      reached(() => {
        calls.opened.push(text)
        return { sessionId: 'sesn_archivist_new' }
      }),
    tell: (sessionId, text) =>
      Effect.suspend(() => {
        calls.told.push({ sessionId, text })
        return behaviour.tell ?? Effect.void
      }),
    news: () => reached(() => behaviour.news ?? quietNews()),
    forget: (sessionId) =>
      reached(() => {
        calls.forgotten.push(sessionId)
      }),
  }
  return { archivist, calls }
}
