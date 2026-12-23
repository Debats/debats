'use server'

import { redirect } from 'next/navigation'
import { Either } from 'effect'
import { positionHref } from '../../domain/read-models/hrefs'
import { movePositionUseCase, PositionMove } from '../../domain/use-cases/move-position'
import { runLive } from '../../infra/live-services'
import { getAuthenticatedContributor } from './get-authenticated-contributor'

export type MovePositionResult = { success: false; error: string }

/** Moves a position to another subject, then leads the contributor to where it now is */
export async function movePositionAction(move: PositionMove): Promise<MovePositionResult> {
  const contributor = await getAuthenticatedContributor()

  const result = await runLive(movePositionUseCase({ ...move, contributor }))

  if (Either.isLeft(result)) {
    return { success: false, error: result.left }
  }

  redirect(positionHref(result.right.subject.slug, result.right.position.slug))
}
