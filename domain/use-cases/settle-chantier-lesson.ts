import { Effect, pipe } from 'effect'
import { ChantierLesson } from '../entities/chantier-lesson'
import { ChantierRepository } from '../repositories/chantier-repository'
import { AgentMemory } from '../services/agent-memory'
import { memoryOf } from '../services/chantier-lessons'
import { chantierFound } from './chantier-preconditions'
import { allowedTo, found } from './preconditions'
import { ContributorIdentity, Rejected } from './types'

export type LessonDecision = 'keep' | 'dismiss'

type SettleChantierLessonParams = {
  contributor: ContributorIdentity | null
  lessonId: string
  decision: LessonDecision
}

export const LESSON_NOT_FOUND = 'Cette leçon n’existe pas.'
export const LESSON_SETTLED = 'Cette leçon a déjà été retenue ou écartée.'

const chantiers = Effect.serviceFunctions(ChantierRepository)
const memory = Effect.serviceFunctions(AgentMemory)

const remembered = (lesson: ChantierLesson) =>
  pipe(
    chantierFound(lesson.chantierId),
    Effect.flatMap((chantier) =>
      memory.remember(memoryOf(lesson, chantier.title ?? chantier.brief)),
    ),
  )

/**
 * A person keeps a lesson the agent of a chantier proposed, and the agent of
 * every chantier to come reads it in its memory; or she dismisses it. The
 * memory is written first: a lesson it could not take stays proposed, to be
 * kept again.
 */
export function settleChantierLessonUseCase(params: SettleChantierLessonParams) {
  return pipe(
    Effect.all({
      contributor: allowedTo(params.contributor, 'admin', 'retenir une leçon de l’agent'),
      lesson: Effect.flatMap(chantiers.findLesson(params.lessonId), found(LESSON_NOT_FOUND)),
    }),
    Effect.filterOrFail(
      ({ lesson }) => lesson.status === 'proposed',
      () => new Rejected(LESSON_SETTLED),
    ),
    Effect.tap(({ lesson }) => (params.decision === 'keep' ? remembered(lesson) : Effect.void)),
    Effect.flatMap(({ contributor, lesson }) =>
      chantiers.settleLesson(
        lesson.id,
        params.decision === 'keep' ? 'kept' : 'dismissed',
        contributor.id,
      ),
    ),
    Effect.flatMap(found(LESSON_NOT_FOUND)),
  )
}
