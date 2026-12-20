'use server'

import { Either } from 'effect'
import { forgetArchivistConversationUseCase } from '../../domain/use-cases/forget-archivist-conversation'
import { runLive } from '../../infra/live-services'
import { getAuthenticatedContributor } from './get-authenticated-contributor'

export type ForgetArchivistConversationResult =
  | { forgotten: true }
  | { forgotten: false; message: string }

/** Ends the conversation with the archivist, so that the next message opens a new one */
export async function forgetArchivistConversationAction(): Promise<ForgetArchivistConversationResult> {
  const contributor = await getAuthenticatedContributor()
  const result = await runLive(forgetArchivistConversationUseCase({ contributor }))
  return Either.isRight(result) ? { forgotten: true } : { forgotten: false, message: result.left }
}
