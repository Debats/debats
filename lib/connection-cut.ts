/**
 * A request that never reached the server, or whose answer never came back,
 * fails as a TypeError; an error the server raised reaches the page as a
 * plain Error.
 */
export const isConnectionCut = (error: unknown): boolean => error instanceof TypeError
