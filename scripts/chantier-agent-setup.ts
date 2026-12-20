/**
 * Sets up, once, what a chantier needs on the Anthropic side: an environment
 * (a container with the network open), a vault holding the site's admin key
 * as an environment variable substituted at egress, the memory every session
 * reads, and the agent itself (model, system prompt, tools, skills). Then
 * the archivist, the agent that keeps that memory, in an environment of its
 * own with no network at all (ADR 0015).
 * Prints the ids to set on the site, never the key.
 *
 * The skills are not published here: the account holds them, the source of
 * their versions (ADR 0015). The agent is given those the
 * system prompt names, at their latest version, and the setup stops when
 * one is missing.
 *
 * Usage:
 *   npm run chantier:setup                     # against .env.local
 *   npm run chantier:setup:production          # against .env.production, plus the Clever variables
 *
 * Environment: ANTHROPIC_API_KEY (the account the sessions run on), ADMIN_API_KEY
 * (the site's key, read from the environment and sent to the vault only),
 * DEBATS_URL only to aim at another site than debats.co (the host the key may
 * be sent to). When CHANTIER_AGENT_ID is set, the agent is updated in place (a
 * new version) instead of created, and so is the archivist when
 * ARCHIVIST_AGENT_ID is; the environments, the vault and the memory store are
 * created only when their id is missing.
 */

import Anthropic from '@anthropic-ai/sdk'
import { ARCHIVIST_SKILLS, ARCHIVIST_SYSTEM } from '../infra/ai/archivist-prompt'
import { CHANTIER_AGENT_SKILLS, CHANTIER_AGENT_SYSTEM } from '../infra/ai/chantier-agent-prompt'
import { skillsNamed } from '../infra/ai/chantier-agent-skills'
import { SITE_URL } from '../app/site'

const AGENT_NAME = 'Agent de contenu Débats.co'
const ARCHIVIST_NAME = 'Archiviste de Débats.co'
const MODEL = 'claude-opus-5-5'

async function main() {
  const env = process.env
  const adminKey = env.ADMIN_API_KEY
  if (!adminKey) throw new Error('ADMIN_API_KEY must be set: the vault holds it')
  const siteHost = new URL(env.DEBATS_URL || SITE_URL).host
  const client = new Anthropic()

  const environmentId = env.CHANTIER_ENVIRONMENT_ID || (await createEnvironment(client))
  const vaultId = env.CHANTIER_VAULT_ID || (await createVault(client, adminKey, siteHost))
  const memoryStoreId = env.CHANTIER_MEMORY_STORE_ID || (await createMemoryStore(client))
  const published = await customSkills(client)
  const definition = agentDefinition(skillsNamed(published, CHANTIER_AGENT_SKILLS))
  const agent = env.CHANTIER_AGENT_ID
    ? await client.beta.agents.update(env.CHANTIER_AGENT_ID, definition)
    : await client.beta.agents.create(definition)

  const archivistEnvironmentId =
    env.ARCHIVIST_ENVIRONMENT_ID || (await createOfflineEnvironment(client))
  const archivistDefinition = archivistAgentDefinition(skillsNamed(published, ARCHIVIST_SKILLS))
  const archivist = env.ARCHIVIST_AGENT_ID
    ? await client.beta.agents.update(env.ARCHIVIST_AGENT_ID, archivistDefinition)
    : await client.beta.agents.create(archivistDefinition)

  console.log('Variables to set on the site (Clever: never with import-vars):')
  console.log(`CHANTIER_ENVIRONMENT_ID=${environmentId}`)
  console.log(`CHANTIER_VAULT_ID=${vaultId}`)
  console.log(`CHANTIER_MEMORY_STORE_ID=${memoryStoreId}`)
  console.log(`CHANTIER_AGENT_ID=${agent.id}`)
  console.log(`(agent version ${agent.version}, ${definition.skills.length} skills)`)
  console.log(`ARCHIVIST_ENVIRONMENT_ID=${archivistEnvironmentId}`)
  console.log(`ARCHIVIST_AGENT_ID=${archivist.id}`)
  console.log(
    `(archivist version ${archivist.version}, ${archivistDefinition.skills.length} skills)`,
  )
}

/** The skills the account publishes, of which each agent is given those its system prompt names */
async function customSkills(client: Anthropic) {
  const published: { id: string; display_name: string }[] = []
  for await (const skill of client.skills.list({ source: 'custom' })) published.push(skill)
  return published
}

/** What the agent learns from one chantier for the others: the chantiers mount it read-only, the site and the archivist write it */
async function createMemoryStore(client: Anthropic): Promise<string> {
  const store = await client.beta.memoryStores.create({
    name: 'Mémoire de l’agent des chantiers',
    description:
      'Les leçons qu’une personne a retenues sur un chantier pour tous les autres : une par fichier, sous /lecons.',
  })
  console.log(`Memory store created: ${store.id}`)
  return store.id
}

/** The sandbox: the network open, since sources are anywhere; packages allowed for the scripts */
async function createEnvironment(client: Anthropic): Promise<string> {
  const environment = await client.beta.environments.create({
    name: 'debats-chantiers',
    config: {
      type: 'cloud',
      networking: { type: 'unrestricted' },
    },
  })
  console.log(`Environment created: ${environment.id}`)
  return environment.id
}

/** The archivist's sandbox: no host, no registry, no MCP server; the memory and the repository are mounted, not reached */
async function createOfflineEnvironment(client: Anthropic): Promise<string> {
  const environment = await client.beta.environments.create({
    name: 'debats-archiviste',
    config: {
      type: 'cloud',
      networking: {
        type: 'limited',
        allowed_hosts: [],
        allow_package_managers: false,
        allow_mcp_servers: false,
      },
    },
  })
  console.log(`Offline environment created: ${environment.id}`)
  return environment.id
}

/** The admin key, substituted at egress into the Authorization header, for the site's host only */
async function createVault(client: Anthropic, adminKey: string, siteHost: string): Promise<string> {
  const vault = await client.beta.vaults.create({ display_name: 'debats-chantiers' })
  await client.beta.vaults.credentials.create(vault.id, {
    display_name: 'ADMIN_API_KEY de Débats.co',
    auth: {
      type: 'environment_variable',
      secret_name: 'ADMIN_API_KEY',
      secret_value: adminKey,
      networking: { type: 'limited', allowed_hosts: [siteHost] },
      injection_location: { header: true, body: false },
    },
  })
  console.log(`Vault created: ${vault.id}`)
  return vault.id
}

function agentDefinition(skills: ReturnType<typeof skillsNamed>) {
  return {
    name: AGENT_NAME,
    model: MODEL,
    system: CHANTIER_AGENT_SYSTEM,
    description:
      'Travaille un chantier de Débats.co : cherche, vérifie et poste des brouillons par l’API.',
    skills,
    tools: [
      {
        type: 'agent_toolset_20260401' as const,
        default_config: { enabled: true, permission_policy: { type: 'always_allow' as const } },
        configs: [
          { name: 'web_search' as const, enabled: true },
          { name: 'web_fetch' as const, enabled: true },
        ],
      },
    ],
  }
}

function archivistAgentDefinition(skills: ReturnType<typeof skillsNamed>) {
  return {
    name: ARCHIVIST_NAME,
    model: MODEL,
    system: ARCHIVIST_SYSTEM,
    description:
      'Tient la mémoire de l’agent des chantiers : relit, corrige, fusionne et retire les leçons à la demande.',
    skills,
    tools: [
      {
        type: 'agent_toolset_20260401' as const,
        default_config: { enabled: true, permission_policy: { type: 'always_allow' as const } },
        configs: [
          { name: 'web_search' as const, enabled: false },
          { name: 'web_fetch' as const, enabled: false },
        ],
      },
    ],
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
