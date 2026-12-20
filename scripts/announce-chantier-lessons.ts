/**
 * Tells the agent of every chantier under way that it may now propose
 * lessons, and asks it for those its chantier already taught. Their sessions
 * were opened without the memory, which only a new session is given. Run it
 * once, after the deployment that brings the lessons, and once
 * CHANTIER_MEMORY_STORE_ID is set where the site runs: a lesson kept could
 * not be written before.
 *
 * Usage:
 *   npm run chantiers:announce-lessons                                 # says who would be told
 *   npm run chantiers:announce-lessons -- --latest 10                  # only the ten chantiers opened last
 *   npm run chantiers:announce-lessons -- --apply <contributor id>     # tells them, in the name of that admin
 *   npm run chantiers:announce-lessons:production -- …                 # the same against debats.co
 *
 * Environment: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, ANTHROPIC_API_KEY,
 * CHANTIER_AGENT_ID, CHANTIER_ENVIRONMENT_ID.
 */

import { Effect, Either, Layer } from 'effect'
import { Chantier, hasAgent } from '../domain/entities/chantier'
import { ChantierRepository } from '../domain/repositories/chantier-repository'
import { ContributorRepository } from '../domain/repositories/contributor-repository'
import { ChantierAgent } from '../domain/services/chantier-agent'
import { chantierTitle } from '../domain/services/chantier-title'
import { announceToChantiersUseCase } from '../domain/use-cases/announce-to-chantiers'
import { runCommand } from '../domain/use-cases/run-command'
import { chantierLessonsAnnouncement } from '../infra/ai/chantier-agent-prompt'
import { chantierAgentConfig, createChantierAgent } from '../infra/ai/chantier-agent-anthropic'
import { createChantierRepository } from '../infra/database/chantier-repository-supabase'
import { createContributorRepository } from '../infra/database/contributor-repository-supabase'
import { createAdminSupabaseClient } from '../infra/supabase/admin'

const nameOf = (chantier: Chantier) => chantier.title ?? chantierTitle(chantier.brief)

const carried = (chantier: Chantier) =>
  chantier.contextTokens === null
    ? 'context not read yet'
    : `${Math.round(chantier.contextTokens / 1000)}k tokens of context`

/** The value given after an option on the command line */
const optionOf = (name: string) => {
  const at = process.argv.indexOf(name)
  return at === -1 ? undefined : process.argv[at + 1]
}

const openedLast = (chantiers: Chantier[], count: number) =>
  [...chantiers].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, count)

async function main() {
  const config = chantierAgentConfig()
  if (!config) throw new Error('CHANTIER_AGENT_ID and CHANTIER_ENVIRONMENT_ID must be set')
  const by = optionOf('--apply')
  const latest = optionOf('--latest')
  if (process.argv.includes('--apply') && !by)
    throw new Error('Give the id of the admin who announces after --apply')
  if (latest !== undefined && !(Number(latest) > 0))
    throw new Error('Give how many chantiers after --latest')

  const supabase = createAdminSupabaseClient()
  const services = Layer.mergeAll(
    Layer.succeed(ChantierRepository, createChantierRepository(supabase)),
    Layer.succeed(ContributorRepository, createContributorRepository(supabase)),
    Layer.succeed(ChantierAgent, createChantierAgent(config)),
  )
  const run = <A, E>(
    effect: Effect.Effect<A, E, ChantierRepository | ContributorRepository | ChantierAgent>,
  ) => Effect.runPromise(Effect.provide(effect, services))

  const reached = (
    await run(Effect.flatMap(ChantierRepository, (repository) => repository.findAll()))
  ).filter(hasAgent)
  const chantiers = latest ? openedLast(reached, Number(latest)) : reached
  const names = new Map(chantiers.map((chantier) => [chantier.id, nameOf(chantier)]))

  if (!by) {
    console.log(
      `${chantiers.length} chantiers would be told (dry run: add --apply <contributor id> to tell them)`,
    )
    for (const chantier of chantiers) {
      console.log(`- ${nameOf(chantier)} (${chantier.status}, ${carried(chantier)})`)
    }
    return
  }

  const contributor = await run(
    Effect.flatMap(ContributorRepository, (repository) => repository.findById(by)),
  )
  const outcome = await runCommand(
    Effect.provide(
      announceToChantiersUseCase({
        contributor,
        chantierIds: chantiers.map(({ id }) => id),
        announcement: chantierLessonsAnnouncement,
      }),
      services,
    ),
  )
  if (Either.isLeft(outcome)) throw new Error(outcome.left)
  for (const { chantierId, refused } of outcome.right) {
    console.log(`- ${names.get(chantierId)}: ${refused ?? 'told'}`)
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
