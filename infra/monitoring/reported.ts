import { Cause, Chunk, Runtime } from 'effect'

const REPORTED = Symbol.for('debats.co/monitoring/reported')

export function markReported<E extends object>(failure: E): E {
  Object.defineProperty(failure, REPORTED, { value: true })
  return failure
}

const wasReported = (failure: unknown): boolean =>
  typeof failure === 'object' && failure !== null && REPORTED in failure

export function wrapsReported(thrown: unknown): boolean {
  if (!Runtime.isFiberFailure(thrown)) return false

  const cause = thrown[Runtime.FiberFailureCauseId]
  const failures = Chunk.toReadonlyArray(Cause.failures(cause))
  return failures.length > 0 && failures.every(wasReported) && Chunk.isEmpty(Cause.defects(cause))
}

export function dropReportedTwice<Event>(
  event: Event,
  hint: { originalException?: unknown },
): Event | null {
  return wrapsReported(hint.originalException) ? null : event
}
