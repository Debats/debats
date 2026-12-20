'use server'

import { Either } from 'effect'
import { tellArchivistUseCase } from '../../domain/use-cases/tell-archivist'
import { runLive } from '../../infra/live-services'
import { getAuthenticatedContributor } from './get-authenticated-contributor'

export type TellArchivistResult = { sent: true } | { sent: false; message: string }

/** A message to the archivist, which opens a conversation when none is under way */
export async function tellArchivistAction(text: unknown): Promise<TellArchivistResult> {
  const contributor = await getAuthenticatedContributor()
  const result = await runLive(
    tellArchivistUseCase({ contributor, text: typeof text === 'string' ? text : '' }),
  )
  return Either.isRight(result) ? { sent: true } : { sent: false, message: result.left }
}
