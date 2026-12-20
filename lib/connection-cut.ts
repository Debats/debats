/**
 * A request that never reached the server, or whose answer never came back,
 * fails as a TypeError; an error the server raised reaches the page as a
 * plain Error.
 */
export const isConnectionCut = (error: unknown): boolean => error instanceof TypeError

export const SKIPPED = Symbol('skipped')

/** For a reading the page repeats: one the connection cut is skipped, any other error goes on */
export const skippedWhenCut = (error: unknown): typeof SKIPPED => {
  if (isConnectionCut(error)) return SKIPPED
  throw error
}
