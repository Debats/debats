import { SupabaseClient } from '@supabase/supabase-js'
import { SearchHitKind } from '../../domain/read-models/search'

/**
 * The ids of the things of one kind a few typed words name, the best match
 * first: the measure of the global search (`search_site` kept to one kind),
 * accents, word order and typos forgiven. A picker asks for a name: what was
 * found in a long text only is left out.
 *
 * Throws what the database refuses: each repository reports it as its own.
 */
export async function namedIds(
  supabase: SupabaseClient,
  kind: SearchHitKind,
  query: string,
  limit: number,
): Promise<string[]> {
  const { data, error } = await supabase.rpc('search_site', {
    p_query: query,
    p_per_kind: limit,
    p_kinds: [kind],
  })
  if (error) throw error
  return (data as { id: string; excerpt: string | null }[])
    .filter((row) => row.excerpt === null)
    .map((row) => row.id)
}

/** The rows read from their ids, back in the order the search ranked them */
export function inSearchOrder<Row extends { id: string | null }>(
  ids: string[],
  rows: Row[],
): Row[] {
  const byId = new Map(rows.map((row) => [row.id, row]))
  return ids.flatMap((id) => byId.get(id) ?? [])
}
