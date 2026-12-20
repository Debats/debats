import { Effect, pipe } from 'effect'
import { Archivist } from '../services/archivist'
import { allowedTo } from './preconditions'
import { ContributorIdentity } from './types'

const archivist = Effect.serviceFunctions(Archivist)

/** Ends the conversation with the archivist; what it wrote in the memory stays */
export function forgetArchivistConversationUseCase(params: {
  contributor: ContributorIdentity | null
}) {
  return pipe(
    allowedTo(params.contributor, 'admin', 'parler à l’archiviste'),
    Effect.flatMap(() => archivist.current()),
    Effect.flatMap((conversation) =>
      conversation ? archivist.forget(conversation.sessionId) : Effect.void,
    ),
  )
}
