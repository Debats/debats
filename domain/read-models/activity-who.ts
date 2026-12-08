export type Who = { kind: 'everyone' } | { kind: 'others' } | { kind: 'one'; actorId: string }

export const EVERYONE: Who = { kind: 'everyone' }
export const OTHERS: Who = { kind: 'others' }
export const one = (actorId: string): Who => ({ kind: 'one', actorId })

export const OTHERS_QUERY = 'sauf-moi'

// Anything but a UUID names nobody, and must not reach the database
const isId = (raw: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)

export function parseWho(raw: string | undefined): Who {
  if (raw === OTHERS_QUERY) return OTHERS
  return raw && isId(raw) ? one(raw) : EVERYONE
}

export function whoQuery(who: Who): string | undefined {
  if (who.kind === 'others') return OTHERS_QUERY
  return who.kind === 'one' ? who.actorId : undefined
}

export interface ActorScope {
  actorId: string | null
  exceptActorId: string | null
}

export const actorsOf = (who: Who, readerId: string): ActorScope => ({
  actorId: who.kind === 'one' ? who.actorId : null,
  exceptActorId: who.kind === 'others' ? readerId : null,
})
