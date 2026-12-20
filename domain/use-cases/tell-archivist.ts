import { Effect, pipe } from 'effect'
import * as S from 'effect/Schema'
import { Archivist } from '../services/archivist'
import { allowedTo, decoded } from './preconditions'
import { ContributorIdentity } from './types'

const TellArchivistInput = S.Struct({
  text: S.Trim.pipe(S.minLength(1)),
})

const archivist = Effect.serviceFunctions(Archivist)

/** A person writes to the archivist: her first message opens a conversation, the next ones carry it on */
export function tellArchivistUseCase(params: {
  contributor: ContributorIdentity | null
  text: string
}) {
  return pipe(
    Effect.all({
      contributor: allowedTo(params.contributor, 'admin', 'parler à l’archiviste'),
      input: decoded(TellArchivistInput)({ text: params.text }),
      conversation: archivist.current(),
    }),
    Effect.flatMap(({ input, conversation }) =>
      conversation
        ? archivist.tell(conversation.sessionId, input.text)
        : Effect.asVoid(archivist.open(input.text)),
    ),
  )
}
