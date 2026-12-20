import Anthropic from '@anthropic-ai/sdk'
import { Effect } from 'effect'
import { Archivist } from '../../domain/services/archivist'
import { AgentUnavailable } from '../../domain/services/chantier-agent'
import { ARCHIVIST_MEMORY_INSTRUCTIONS } from './archivist-prompt'
import { DEFAULT_REPOSITORY_URL } from './chantier-agent-anthropic'
import { attempt, managedSessions } from './managed-session'

export interface ArchivistConfig {
  agentId: string
  /** A sandbox with no network: what the archivist knows comes from the repository and the memory */
  environmentId: string
  memoryStoreId: string
  repositoryUrl: string
  repositoryToken?: string
  /** The hard cap on what one conversation may spend, in US cents */
  budgetCents: number
}

const BUDGET_CENTS = 500

export const ARCHIVIST_NOT_CONFIGURED =
  'L’archiviste n’est pas configuré : ARCHIVIST_AGENT_ID, ARCHIVIST_ENVIRONMENT_ID ou CHANTIER_MEMORY_STORE_ID manque.'

/** The configuration the environment gives, or null when the archivist is not set up */
export function archivistConfig(
  env: Record<string, string | undefined> = process.env,
): ArchivistConfig | null {
  const agentId = env.ARCHIVIST_AGENT_ID
  const environmentId = env.ARCHIVIST_ENVIRONMENT_ID
  const memoryStoreId = env.CHANTIER_MEMORY_STORE_ID
  if (!agentId || !environmentId || !memoryStoreId) return null
  return {
    agentId,
    environmentId,
    memoryStoreId,
    repositoryUrl: env.CHANTIER_REPOSITORY_URL || DEFAULT_REPOSITORY_URL,
    repositoryToken: env.CHANTIER_REPOSITORY_TOKEN || undefined,
    budgetCents: BUDGET_CENTS,
  }
}

/**
 * The archivist as a Managed Agents session: the memory mounted for writing,
 * the repository for reading, no vault and no network. The conversation
 * under way is the last session of the agent; ending it erases it.
 */
export function createArchivist(config: ArchivistConfig | null): Archivist {
  if (!config) {
    const notConfigured = Effect.fail(new AgentUnavailable(ARCHIVIST_NOT_CONFIGURED))
    return {
      current: () => notConfigured,
      open: () => notConfigured,
      tell: () => notConfigured,
      news: () => notConfigured,
      forget: () => notConfigured,
    }
  }

  const sessions = new Anthropic().beta.sessions
  const managed = managedSessions(sessions)

  return {
    current: () =>
      attempt(async () => {
        const page = await sessions.list({ agent_id: config.agentId, order: 'desc', limit: 1 })
        const latest = page.data[0]
        return latest ? { sessionId: latest.id } : null
      }),

    open: (text) =>
      attempt(async () => {
        const session = await sessions.create({
          agent: config.agentId,
          environment_id: config.environmentId,
          title: 'Mémoire de l’agent des chantiers',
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
            {
              type: 'memory_store',
              memory_store_id: config.memoryStoreId,
              access: 'read_write',
              instructions: ARCHIVIST_MEMORY_INSTRUCTIONS,
            },
          ],
          initial_events: [{ type: 'user.message', content: [{ type: 'text', text }] }],
        })
        return { sessionId: session.id }
      }),

    tell: managed.tell,
    news: (sessionId) => managed.newsSince(sessionId, null),
    forget: managed.forget,
  }
}
