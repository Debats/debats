import { Effect } from 'effect'
import { NextRequest, NextResponse } from 'next/server'
import { createChantierRepository } from '../../../../infra/database/chantier-repository-supabase'
import { createAdminSupabaseClient } from '../../../../infra/supabase/admin'
import { checkAdminApiKey } from '../../admin-auth'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type ChantierRouteContext = { params: Promise<{ id: string }> }

/** The repository of the chantier the request of its agent names, or the answer that says why there is none */
export async function chantierNamed(request: NextRequest, { params }: ChantierRouteContext) {
  if (!checkAdminApiKey(request)) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  const { id } = await params
  if (!UUID.test(id)) {
    return { response: NextResponse.json({ error: 'Invalid chantier id' }, { status: 400 }) }
  }
  const chantiers = createChantierRepository(createAdminSupabaseClient())
  const found = await Effect.runPromise(Effect.either(chantiers.findById(id)))
  if (found._tag === 'Left') {
    return { response: NextResponse.json({ error: 'Database error' }, { status: 500 }) }
  }
  if (found.right === null) {
    return { response: NextResponse.json({ error: 'Chantier not found' }, { status: 404 }) }
  }
  return { id, chantiers }
}
