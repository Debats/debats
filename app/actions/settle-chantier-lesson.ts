'use server'

import { Either } from 'effect'
import { ChantierLesson } from '../../domain/entities/chantier-lesson'
import {
  LessonDecision,
  settleChantierLessonUseCase,
} from '../../domain/use-cases/settle-chantier-lesson'
import { runLive } from '../../infra/live-services'
import { getAuthenticatedContributor } from './get-authenticated-contributor'

export type SettleChantierLessonResult =
  | { settled: true; lesson: ChantierLesson }
  | { settled: false; message: string }

const DECISIONS: readonly LessonDecision[] = ['keep', 'dismiss']

const isDecision = (value: unknown): value is LessonDecision =>
  DECISIONS.includes(value as LessonDecision)

/** Keeps a lesson the agent proposed, into the memory of every chantier to come, or dismisses it */
export async function settleChantierLessonAction(
  lessonId: unknown,
  decision: unknown,
): Promise<SettleChantierLessonResult> {
  if (!isDecision(decision)) return { settled: false, message: 'Décision inconnue.' }
  const contributor = await getAuthenticatedContributor()
  const result = await runLive(
    settleChantierLessonUseCase({
      contributor,
      lessonId: typeof lessonId === 'string' ? lessonId : '',
      decision,
    }),
  )
  return Either.isRight(result)
    ? { settled: true, lesson: result.right }
    : { settled: false, message: result.left }
}
