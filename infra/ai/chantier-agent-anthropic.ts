import Anthropic from '@anthropic-ai/sdk'
import { Effect, pipe } from 'effect'
import { AgentUnavailable, ChantierAgent } from '../../domain/services/chantier-agent'
import { capPushedFurther } from '../../domain/services/chantier-budget'
import { chantierTitle } from '../../domain/services/chantier-title'
import { SITE_URL } from '../../app/site'
import {
  chantierMemoryInstructions,
  chantierOpeningMessage,
  chantierTakeoverMessage,
} from './chantier-agent-prompt'
import { spendReadingOf } from './chantier-session-news'
import { attempt, managedSessions } from './managed-session'

/**
 * What a managed session needs to run a chantier. All of it is set up once
 * (scripts/chantier-agent-setup.ts) and read from the environment here.
 */
export interface ChantierAgentConfig {
  agentId: string
  environmentId: string
  vaultIds: string[]
  repositoryUrl: string
  /** Needed for a private repository */
  repositoryToken?: string
  siteUrl: string
  /** The hard cap on what one session may spend, in US cents */
  budgetCents: number
  /** The memory every session reads and none writes: the site and the archivist do; null until it is set up */
  memoryStoreId: string | null
}

export const DEFAULT_REPOSITORY_URL = 'https://github.com/Debats/debats'
const DEFAULT_BUDGET_CENTS = 2000

export const NOT_CONFIGURED =
  'L’agent des chantiers n’est pas configuré : CHANTIER_AGENT_ID et CHANTIER_ENVIRONMENT_ID manquent.'
export const PUSH_REFUSED =
  'Anthropic a refusé de repousser le budget de cette session. Le détail est dans Sentry.'
export const NO_CAP = 'La session de ce chantier n’a pas de plafond de dépense : rien à repousser.'

/** The configuration the environment gives, or null when the chantiers are not set up */
export function chantierAgentConfig(
  env: Record<string, string | undefined> = process.env,
): ChantierAgentConfig | null {
  const agentId = env.CHANTIER_AGENT_ID
  const environmentId = env.CHANTIER_ENVIRONMENT_ID
  if (!agentId || !environmentId) return null
  return {
    agentId,
    environmentId,
    vaultIds: env.CHANTIER_VAULT_ID ? [env.CHANTIER_VAULT_ID] : [],
    repositoryUrl: env.CHANTIER_REPOSITORY_URL || DEFAULT_REPOSITORY_URL,
    repositoryToken: env.CHANTIER_REPOSITORY_TOKEN || undefined,
    /* The site itself, unless the agent is pointed at another one */
    siteUrl: env.DEBATS_URL || SITE_URL,
    budgetCents: Number(env.CHANTIER_BUDGET_CENTS) || DEFAULT_BUDGET_CENTS,
    memoryStoreId: env.CHANTIER_MEMORY_STORE_ID || null,
  }
}

/**
 * The chantier agent as a Managed Agents session: one session per chantier,
 * opened on the brief with the repository mounted and the vault attached,
 * told the person's messages, read back for its own.
 */
export function createChantierAgent(config: ChantierAgentConfig | null): ChantierAgent {
  if (!config) {
    const notConfigured = Effect.fail(new AgentUnavailable(NOT_CONFIGURED))
    return {
      open: () => notConfigured,
      reopen: () => notConfigured,
      tell: () => notConfigured,
      spend: () => notConfigured,
      pushBudget: () => notConfigured,
      newsSince: () => notConfigured,
      interrupt: () => notConfigured,
      forget: () => notConfigured,
    }
  }

  const client = new Anthropic()
  const sessions = client.beta.sessions
  const managed = managedSessions(sessions)

  /* The session alone, its events left unread: one request, which is what a list of chantiers can afford */
  const spend = (sessionId: string) =>
    Effect.map(
      attempt(() => sessions.retrieve(sessionId)),
      spendReadingOf,
    )

  /* A session of a chantier, started on its first message: the same agent, sandbox, vault and cap however it opens */
  const sessionOpenedOn = (
    chantier: { id: string; brief: string; title: string | null },
    firstMessage: string,
  ) =>
    attempt(async () => {
      const session = await sessions.create({
        agent: config.agentId,
        environment_id: config.environmentId,
        title: chantier.title ?? chantierTitle(chantier.brief),
        metadata: { chantier: chantier.id },
        vault_ids: config.vaultIds,
        budget: {
          type: 'limit',
          max_list_cost: { amount: String(config.budgetCents), currency: 'USD' },
        },
        resources: [
          {
            type: 'github_repository',
            url: config.repositoryUrl,
            ...(config.repositoryToken ? { authorization_token: config.repositoryToken } : {}),
          },
          ...(config.memoryStoreId
            ? [
                {
                  type: 'memory_store' as const,
                  memory_store_id: config.memoryStoreId,
                  access: 'read_only' as const,
                  instructions: chantierMemoryInstructions(chantier.id),
                },
              ]
            : []),
        ],
        initial_events: [{ type: 'user.message', content: [{ type: 'text', text: firstMessage }] }],
      })
      return { sessionId: session.id }
    })

  return {
    open: (chantier) => sessionOpenedOn(chantier, chantierOpeningMessage(chantier, config.siteUrl)),

    reopen: (chantier) =>
      sessionOpenedOn(
        chantier,
        chantierTakeoverMessage(chantier, config.siteUrl, {
          remembers: config.memoryStoreId !== null,
        }),
      ),

    tell: managed.tell,

    newsSince: managed.newsSince,

    spend,

    /* The cap is moved from what the session says now, not from what the page last read */
    pushBudget: (sessionId, stepCents) =>
      pipe(
        spend(sessionId),
        Effect.flatMap(({ spend: spent }) => {
          if (!spent) return Effect.fail(new AgentUnavailable(NO_CAP))
          const capCents = capPushedFurther(spent, stepCents)
          return Effect.as(
            attempt(
              () =>
                sessions.update(sessionId, {
                  budget: {
                    type: 'limit',
                    max_list_cost: { amount: String(capCents), currency: 'USD' },
                  },
                }),
              PUSH_REFUSED,
            ),
            { ...spent, capCents, reached: false },
          )
        }),
      ),

    interrupt: (sessionId) =>
      Effect.asVoid(
        attempt(() => sessions.events.send(sessionId, { events: [{ type: 'user.interrupt' }] })),
      ),

    forget: managed.forget,
  }
}
