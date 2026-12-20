import Anthropic from '@anthropic-ai/sdk'
import * as Sentry from '@sentry/nextjs'
import { Effect } from 'effect'
import { AgentNews, AgentUnavailable, BudgetReached } from '../../domain/services/chantier-agent'
import { isIdle, isStep, newsOf, SessionEventLike } from './chantier-session-news'

export const UNREACHABLE = 'L’agent ne répond pas pour le moment. Réessayez dans un instant.'
export const NEEDS_CONSOLE =
  'L’agent a refusé cette demande : il attend peut-être une décision dans la console Anthropic. Le détail est dans Sentry.'

/** How many events are looked back through for the last stop and the last step, when a batch lacks one */
const LOOKBACK = 50

/**
 * What stopped a call, in the words the person reads; the cause goes to
 * Sentry. A request the session refuses (400) says why in the words of what
 * was asked: a message is refused for one reason, a budget for another.
 */
const unavailable =
  (refused: string) =>
  (error: unknown): AgentUnavailable => {
    Sentry.captureException(error, { tags: { feature: 'chantier' } })
    const status = error instanceof Anthropic.APIError ? error.status : undefined
    return new AgentUnavailable(status === 400 ? refused : UNREACHABLE, error)
  }

export const attempt = <A>(run: () => Promise<A>, refused: string = NEEDS_CONSOLE) =>
  Effect.tryPromise({ try: run, catch: unavailable(refused) })

/** How Anthropic opens the refusal of a session that met its cap; the request is a 400 like any other refusal */
const BUDGET_REFUSAL = 'session budget reached'

/**
 * Whether a call was refused because the session met its cap. Read on the
 * words of the refusal, the only place Anthropic says it; were they to
 * change, the refusal would be reported as any other, not passed over.
 */
export function refusedAtBudget(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  return (error as { status?: unknown }).status === 400 && error.message.includes(BUDGET_REFUSAL)
}

/** A message sent to a session: one stopped at its cap says so, and that is no fault to report */
const attemptToTell = (run: () => Promise<unknown>) =>
  Effect.tryPromise({
    try: run,
    catch: (error) =>
      refusedAtBudget(error) ? new BudgetReached() : unavailable(NEEDS_CONSOLE)(error),
  })

/** What any managed session is asked, whatever agent runs in it */
export function managedSessions(sessions: Anthropic['beta']['sessions']) {
  /* From the cursor included: an event that shares its time is read again, and mirrored once */
  const eventsSince = async (sessionId: string, after: string | null) => {
    const events: SessionEventLike[] = []
    const page = sessions.events.list(sessionId, {
      order: 'asc',
      ...(after ? { 'created_at[gte]': after } : {}),
    })
    for await (const event of page) events.push(event as SessionEventLike)
    return events
  }

  /* The last stop and the last step may have been read in an earlier batch: the last few events are looked at again, the latest first, one page only */
  const lookedBack = async (sessionId: string): Promise<SessionEventLike[]> => {
    const page = await sessions.events.list(sessionId, { order: 'desc', limit: LOOKBACK })
    return page.data as SessionEventLike[]
  }

  return {
    tell: (sessionId: string, text: string) =>
      Effect.asVoid(
        attemptToTell(() =>
          sessions.events.send(sessionId, {
            events: [{ type: 'user.message', content: [{ type: 'text', text }] }],
          }),
        ),
      ),

    newsSince: (
      sessionId: string,
      after: string | null,
    ): Effect.Effect<AgentNews, AgentUnavailable> =>
      attempt(async () => {
        const [session, events] = await Promise.all([
          sessions.retrieve(sessionId),
          eventsSince(sessionId, after),
        ])
        /* At rest, a batch that lacks the last stop or the last step is completed from the events before it */
        const incomplete =
          session.status === 'idle' && !(events.some(isIdle) && events.some(isStep))
        const before = incomplete ? await lookedBack(sessionId) : []
        return newsOf(session, events, before.find(isIdle), before.find(isStep))
      }),

    /* A session Anthropic no longer has is as forgotten as one it just erased */
    forget: (sessionId: string) =>
      Effect.asVoid(
        attempt(() =>
          sessions.delete(sessionId).catch((error: unknown) => {
            if (error instanceof Anthropic.APIError && error.status === 404) return
            throw error
          }),
        ),
      ),
  }
}
