import type { ActionResult } from '../../../actions/validate-draft-action'

export type InTurnReview =
  | { outcome: 'done'; settled: number }
  | { outcome: 'refused'; settled: number; stoppedAt: string; error: string }
  | { outcome: 'cut'; settled: number; stoppedAt: string }

type ReviewInTurnOptions = {
  onSettled: (settled: number) => void
  wait?: (ms: number) => Promise<void>
}

type Attempt = { kind: 'answered'; result: ActionResult } | { kind: 'cut' }

const TRIES = 3
const PAUSE_BEFORE_TRYING_AGAIN_MS = 3000

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** A request that never reached the server, or whose answer never came back, fails as a TypeError */
const isCut = (error: unknown) => error instanceof TypeError

/**
 * Reviews the drafts one after the other, stopping at the first refused. A
 * draft whose review was cut on the way is tried again, as reviewing it again
 * decides nothing new: a validation writes nothing it already wrote, a
 * rejection or a request for revision sets the same status.
 */
export async function reviewInTurn(
  draftIds: readonly string[],
  review: (draftId: string) => Promise<ActionResult>,
  { onSettled, wait = sleep }: ReviewInTurnOptions,
): Promise<InTurnReview> {
  let settled = 0
  for (const draftId of draftIds) {
    const attempt = await despiteCuts(() => review(draftId), wait, TRIES)
    if (attempt.kind === 'cut') return { outcome: 'cut', settled, stoppedAt: draftId }
    if (!attempt.result.success) {
      return { outcome: 'refused', settled, stoppedAt: draftId, error: attempt.result.error }
    }
    settled += 1
    onSettled(settled)
  }
  return { outcome: 'done', settled }
}

async function despiteCuts(
  review: () => Promise<ActionResult>,
  wait: (ms: number) => Promise<void>,
  triesLeft: number,
): Promise<Attempt> {
  try {
    return { kind: 'answered', result: await review() }
  } catch (error) {
    if (!isCut(error)) throw error
    if (triesLeft === 1) return { kind: 'cut' }
    await wait(PAUSE_BEFORE_TRYING_AGAIN_MS)
    return despiteCuts(review, wait, triesLeft - 1)
  }
}
