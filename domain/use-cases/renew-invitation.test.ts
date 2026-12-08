import { describe, it, expect } from 'vitest'
import { Either, Effect, Layer } from 'effect'
import { invitationAccepted, invitationSent, invitationStream } from '../aggregates/invitation'
import { inMemoryUnitOfWork } from '../events/event-store-memory'
import { renewInvitationUseCase } from './renew-invitation'
import { ADMIN } from './chantier-test-helpers'
import { runWith } from './command-test-helpers'
import { deedsIn } from './contributor-test-helpers'

const invitationId = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d'
const jean = { inviteeEmail: 'jean@example.com', inviteeName: 'Jean Dupont' }

async function journalWithInvitation(...after: ReturnType<typeof invitationAccepted>[]) {
  const unit = inMemoryUnitOfWork()
  await Effect.runPromise(
    unit.journal.append(invitationStream(invitationId), 0, [invitationSent(jean)], {
      actorId: 'inviter-uuid',
    }),
  )
  if (after.length > 0) {
    await Effect.runPromise(
      unit.journal.append(invitationStream(invitationId), 1, after, { actorId: 'invitee-uuid' }),
    )
  }
  return unit
}

const execute = runWith(Layer.empty)

describe('renewInvitationUseCase', () => {
  it('renews a pending invitation on behalf of the admin, and says whom to write to', async () => {
    const unit = await journalWithInvitation()

    const result = await execute(
      renewInvitationUseCase({ contributor: ADMIN, invitationId }),
      unit.run,
    )

    expect(Either.isRight(result) && result.right).toMatchObject({
      inviteeEmail: 'jean@example.com',
      inviteeName: 'Jean Dupont',
      status: 'pending',
    })
    expect(deedsIn(unit.journal).map((e) => [e.type, e.actorId])).toEqual([
      ['InvitationSent', 'inviter-uuid'],
      ['InvitationRenewed', ADMIN.id],
    ])
  })

  it('is refused to a contributor who does not administer the site', async () => {
    const unit = await journalWithInvitation()

    const result = await execute(
      renewInvitationUseCase({ contributor: { id: 'someone', reputation: 10 }, invitationId }),
      unit.run,
    )

    expect(Either.isLeft(result)).toBe(true)
    expect(deedsIn(unit.journal).map((e) => e.type)).toEqual(['InvitationSent'])
  })

  it('is refused for an invitation already accepted', async () => {
    const unit = await journalWithInvitation(invitationAccepted('invitee-uuid'))

    const result = await execute(
      renewInvitationUseCase({ contributor: ADMIN, invitationId }),
      unit.run,
    )

    expect(Either.isLeft(result) && result.left).toContain('déjà été acceptée')
  })
})
