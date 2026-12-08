import { Effect, pipe } from 'effect'
import { renewInvitation } from '../aggregates/invitation'
import { runUnitOfWork } from '../events/unit-of-work'
import { decideOnInvitation } from './invitation-stream'
import { allowedTo } from './preconditions'
import { ContributorIdentity } from './types'

type RenewInvitationParams = {
  contributor: ContributorIdentity | null
  invitationId: string
}

/** An admin sends a pending invitation again: it runs its days afresh, from now */
export function renewInvitationUseCase(params: RenewInvitationParams) {
  return pipe(
    allowedTo(params.contributor, 'admin', 'renvoyer une invitation'),
    Effect.flatMap((admin) =>
      runUnitOfWork((events) =>
        decideOnInvitation(events, params.invitationId, admin.id, renewInvitation()),
      ),
    ),
    Effect.map(({ state }) => state.invitation),
  )
}
