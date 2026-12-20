import { Effect } from 'effect'
import { NextRequest, NextResponse } from 'next/server'
import { parseProposedLesson } from '../../../../../domain/services/chantier-lessons'
import { chantierNamed, ChantierRouteContext } from '../chantier-named'

/**
 * The agent proposes a lesson for every chantier to come. It waits on the
 * page of the chantier until a person keeps it, and it is written into the
 * memory of the agent, or dismisses it.
 */
export async function POST(request: NextRequest, context: ChantierRouteContext) {
  const named = await chantierNamed(request, context)
  if ('response' in named) return named.response

  const body: unknown = await request.json().catch(() => null)
  const parsed = parseProposedLesson(body)
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 })

  const proposed = await Effect.runPromise(
    Effect.either(named.chantiers.proposeLesson(named.id, parsed.lesson)),
  )
  if (proposed._tag === 'Left') {
    return NextResponse.json({ error: 'Database error' }, { status: 500 })
  }
  return NextResponse.json(
    { id: proposed.right.id, status: proposed.right.status },
    { status: 201 },
  )
}
