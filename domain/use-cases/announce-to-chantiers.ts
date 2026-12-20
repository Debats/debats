import { Effect, pipe } from 'effect'
import { Chantier, hasAgent } from '../entities/chantier'
import { ChantierRepository } from '../repositories/chantier-repository'
import { AgentUnavailable, BudgetReached } from '../services/chantier-agent'
import { deliveredToChantier } from './chantier-delivery'
import { allowedTo } from './preconditions'
import { ContributorIdentity } from './types'

type AnnounceToChantiersParams = {
  contributor: ContributorIdentity | null
  /** The chantiers to tell; those among them with no agent to reach are left alone */
  chantierIds: readonly string[]
  /** What the agent of a chantier is told, in the words of that chantier */
  announcement: (chantierId: string) => string
}

/** What came of the announcement for one chantier: why its session refused it, or null when the agent heard it */
export type ChantierAnnounced = { chantierId: string; refused: string | null }

const chantiers = Effect.serviceFunctions(ChantierRepository)

const refusedBecause = (refusal: AgentUnavailable | BudgetReached) =>
  Effect.succeed(refusal.message)

/**
 * The site tells the agents of the chantiers named what changed in how
 * they work. A chantier closed, ended, or whose agent was never launched has
 * no one to tell. A session that refuses is named with its reason, and the
 * others are told all the same.
 */
export function announceToChantiersUseCase(params: AnnounceToChantiersParams) {
  const announcedTo = (chantier: Chantier, by: string) =>
    pipe(
      deliveredToChantier(chantier, 'site', params.announcement(chantier.id), by),
      Effect.as(null),
      Effect.catchTags({ AgentUnavailable: refusedBecause, BudgetReached: refusedBecause }),
      Effect.map((refused): ChantierAnnounced => ({ chantierId: chantier.id, refused })),
    )

  const named = new Set(params.chantierIds)

  return pipe(
    allowedTo(params.contributor, 'admin', 'annoncer une nouveauté aux chantiers'),
    Effect.flatMap((contributor) =>
      Effect.flatMap(chantiers.findAll(), (all) =>
        Effect.forEach(
          all.filter((chantier) => named.has(chantier.id) && hasAgent(chantier)),
          (chantier) => announcedTo(chantier, contributor.id),
        ),
      ),
    ),
  )
}
