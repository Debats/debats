'use server'

import { Either } from 'effect'
import {
  ArchivistConversation,
  followArchivistUseCase,
} from '../../domain/use-cases/follow-archivist'
import { runLive } from '../../infra/live-services'
import { getAuthenticatedContributor } from './get-authenticated-contributor'

export type FollowArchivistResult =
  | { followed: true; conversation: ArchivistConversation | null }
  | { followed: false; message: string }

/** The conversation with the archivist as it stands: the page polls this while the archivist works */
export async function followArchivistAction(): Promise<FollowArchivistResult> {
  const contributor = await getAuthenticatedContributor()
  const result = await runLive(followArchivistUseCase({ contributor }))
  return Either.isRight(result)
    ? { followed: true, conversation: result.right }
    : { followed: false, message: result.left }
}
