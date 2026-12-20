import { describe, expect, it } from 'vitest'
import { Effect, Either, Layer } from 'effect'
import { AgentMemory, Memory } from '../services/agent-memory'
import { AgentUnavailable } from '../services/chantier-agent'
import { memoryOf } from '../services/chantier-lessons'
import {
  aChantier,
  ADMIN,
  aLesson,
  chantierFakes,
  fakeAgent,
  inMemoryChantiers,
} from './chantier-test-helpers'
import { runWith } from './command-test-helpers'
import {
  LESSON_NOT_FOUND,
  LESSON_SETTLED,
  settleChantierLessonUseCase,
} from './settle-chantier-lesson'

function fakeMemory(remember: Effect.Effect<void, AgentUnavailable> = Effect.void) {
  const remembered: Memory[] = []
  const memory: AgentMemory = {
    remember: (written) =>
      Effect.flatMap(remember, () =>
        Effect.sync(() => {
          remembered.push(written)
        }),
      ),
  }
  return { memory, remembered }
}

function setUp(remember?: Effect.Effect<void, AgentUnavailable>) {
  const chantiers = inMemoryChantiers([aChantier({ title: 'Éoliennes' })], [aLesson()])
  const { memory, remembered } = fakeMemory(remember)
  const run = runWith(
    Layer.merge(
      chantierFakes(chantiers.repository, fakeAgent().agent),
      Layer.succeed(AgentMemory, memory),
    ),
  )
  return { chantiers, remembered, run }
}

describe('settleChantierLessonUseCase', () => {
  it('writes a lesson kept into the memory of the agent, then marks it kept by who kept it', async () => {
    const { chantiers, remembered, run } = setUp()
    const result = await run(
      settleChantierLessonUseCase({ contributor: ADMIN, lessonId: 'lesson-1', decision: 'keep' }),
    )

    expect(Either.isRight(result)).toBe(true)
    expect(remembered).toEqual([memoryOf(aLesson(), 'Éoliennes')])
    expect(chantiers.lessons.get('lesson-1')).toMatchObject({ status: 'kept', settledBy: ADMIN.id })
  })

  it('leaves the memory alone for a lesson dismissed', async () => {
    const { chantiers, remembered, run } = setUp()
    await run(
      settleChantierLessonUseCase({
        contributor: ADMIN,
        lessonId: 'lesson-1',
        decision: 'dismiss',
      }),
    )

    expect(remembered).toHaveLength(0)
    expect(chantiers.lessons.get('lesson-1')).toMatchObject({
      status: 'dismissed',
      settledBy: ADMIN.id,
    })
  })

  it('keeps the lesson proposed when the memory could not be written: it can be kept again', async () => {
    const { chantiers, run } = setUp(Effect.fail(new AgentUnavailable('La mémoire ne répond pas.')))
    const result = await run(
      settleChantierLessonUseCase({ contributor: ADMIN, lessonId: 'lesson-1', decision: 'keep' }),
    )

    expect(result).toEqual(Either.left('La mémoire ne répond pas.'))
    expect(chantiers.lessons.get('lesson-1')?.status).toBe('proposed')
  })

  it('refuses a lesson already settled: it is in the memory or out of it for good', async () => {
    const { run } = setUp()
    await run(
      settleChantierLessonUseCase({
        contributor: ADMIN,
        lessonId: 'lesson-1',
        decision: 'dismiss',
      }),
    )
    const again = await run(
      settleChantierLessonUseCase({ contributor: ADMIN, lessonId: 'lesson-1', decision: 'keep' }),
    )

    expect(again).toEqual(Either.left(LESSON_SETTLED))
  })

  it('refuses a lesson it does not know', async () => {
    const { run } = setUp()
    const result = await run(
      settleChantierLessonUseCase({ contributor: ADMIN, lessonId: 'nope', decision: 'keep' }),
    )

    expect(result).toEqual(Either.left(LESSON_NOT_FOUND))
  })

  it('is for admins only', async () => {
    const { remembered, run } = setUp()
    const result = await run(
      settleChantierLessonUseCase({
        contributor: { id: 'someone', reputation: 10 },
        lessonId: 'lesson-1',
        decision: 'keep',
      }),
    )

    expect(Either.isLeft(result)).toBe(true)
    expect(remembered).toHaveLength(0)
  })
})
