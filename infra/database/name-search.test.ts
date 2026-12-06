import { describe, it, expect, beforeAll } from 'vitest'
import { Effect } from 'effect'
import { createAdminSupabaseClient } from '../supabase/admin'
import { createArgumentRepository } from './argument-repository-supabase'
import { createOrganisationRepository } from './organisation-repository-supabase'
import { createPublicFigureRepository } from './public-figure-repository-supabase'
import { createSubjectRepository } from './subject-repository-supabase'

/**
 * The pickers of the forms search by name with the measure of the global
 * search. Runs against the local database (`npm run test:db`), on the rows it
 * holds.
 */
const hasDatabase = Boolean(process.env.DATABASE_URL)

/** Without accents, in lower case, as a hurried typist would */
const mangled = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const wordsOf = (text: string) => mangled(text).match(/[a-z0-9]+/g) ?? []

describe.skipIf(!hasDatabase)('the searches of the forms', () => {
  let supabase: ReturnType<typeof createAdminSupabaseClient>

  beforeAll(() => {
    supabase = createAdminSupabaseClient()
  })

  it('finds a subject under its title typed without accents, and first', async () => {
    const { data: subjects } = await supabase
      .from('subjects')
      .select('id, title')
      .is('deleted_at', null)
    const accented = subjects?.find((s) => mangled(s.title) !== s.title.toLowerCase())
    if (!accented) throw new Error('No subject with an accent in its title')

    const found = await Effect.runPromise(
      createSubjectRepository(supabase).searchByTitle(mangled(accented.title)),
    )

    expect(found[0]?.id).toBe(accented.id)
  })

  it('does not find a subject by its long text: a picker asks for a name', async () => {
    const { data: subjects } = await supabase
      .from('subjects')
      .select('title, problem')
      .is('deleted_at', null)
    const titles = (subjects ?? []).map((s) => mangled(s.title)).join(' ')
    const word = (subjects ?? [])
      .flatMap((s) => wordsOf(s.problem))
      .find((w) => w.length >= 10 && !titles.includes(w.slice(0, 5)))
    if (!word) throw new Error('No problem holds a word unlike every title')

    const found = await Effect.runPromise(createSubjectRepository(supabase).searchByTitle(word))

    expect(found.map((s) => s.title)).toEqual([])
  })

  it('finds a public figure under a misspelt name', async () => {
    const found = await Effect.runPromise(
      createPublicFigureRepository(supabase).searchByName('melanchon'),
    )

    expect(found.map((f) => f.name)).toEqual(['Jean-Luc Mélenchon'])
  })

  it('does not find a public figure by her occupation', async () => {
    const found = await Effect.runPromise(
      createPublicFigureRepository(supabase).searchByName('ministre'),
    )

    expect(found.filter((f) => !wordsOf(f.name).some((w) => w.startsWith('minist')))).toEqual([])
  })

  it('puts first the organisation whose acronym is typed', async () => {
    const { data: organisations } = await supabase
      .from('organisations')
      .select('id, acronym')
      .is('deleted_at', null)
      .not('acronym', 'is', null)
    const known = organisations?.find((o) => /^[A-Z]{2,3}$/.test(o.acronym ?? ''))
    if (!known?.acronym) throw new Error('No organisation with a short acronym')

    const found = await Effect.runPromise(
      createOrganisationRepository(supabase).searchByName(known.acronym.toLowerCase()),
    )

    expect(found[0]?.id).toBe(known.id)
  })

  it('finds an argument under its title typed without accents', async () => {
    const { data: args } = await supabase
      .from('arguments')
      .select('id, title')
      .is('deleted_at', null)
    const accented = args?.find((a) => mangled(a.title) !== a.title.toLowerCase())
    if (!accented) throw new Error('No argument with an accent in its title')

    const found = await Effect.runPromise(
      createArgumentRepository(supabase).search(mangled(accented.title)),
    )

    expect(found[0]?.id).toBe(accented.id)
  })

  it('finds nothing under a query that holds no letter', async () => {
    const found = await Effect.runPromise(createSubjectRepository(supabase).searchByTitle('%_'))

    expect(found).toEqual([])
  })
})
