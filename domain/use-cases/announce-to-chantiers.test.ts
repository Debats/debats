import { describe, expect, it } from 'vitest'
import { Effect, Either } from 'effect'
import { AgentUnavailable, BUDGET_REACHED, BudgetReached } from '../services/chantier-agent'
import {
  aChantier,
  ADMIN,
  chantierFakes,
  fakeAgent,
  inMemoryChantiers,
} from './chantier-test-helpers'
import { runWith } from './command-test-helpers'
import { announceToChantiersUseCase } from './announce-to-chantiers'

const announcement = (chantierId: string) => `Nouveauté pour ${chantierId}`

describe('announceToChantiersUseCase', () => {
  it('tells each chantier its own announcement, keeps it in the thread as the site’s, and sets the agent to work', async () => {
    const chantiers = inMemoryChantiers([
      aChantier({ id: 'chantier-1', sessionId: 'sesn_1', status: 'waiting' }),
      aChantier({ id: 'chantier-2', sessionId: 'sesn_2', status: 'working' }),
    ])
    const { agent, calls } = fakeAgent()
    const result = await runWith(chantierFakes(chantiers.repository, agent))(
      announceToChantiersUseCase({
        contributor: ADMIN,
        chantierIds: ['chantier-1', 'chantier-2'],
        announcement,
      }),
    )

    expect(calls.told).toEqual([
      { sessionId: 'sesn_1', text: 'Nouveauté pour chantier-1' },
      { sessionId: 'sesn_2', text: 'Nouveauté pour chantier-2' },
    ])
    expect(
      chantiers.messages.map(({ chantierId, role, text }) => ({ chantierId, role, text })),
    ).toEqual([
      { chantierId: 'chantier-1', role: 'site', text: 'Nouveauté pour chantier-1' },
      { chantierId: 'chantier-2', role: 'site', text: 'Nouveauté pour chantier-2' },
    ])
    expect(chantiers.rows.get('chantier-1')?.status).toBe('working')
    expect(result).toEqual(
      Either.right([
        { chantierId: 'chantier-1', refused: null },
        { chantierId: 'chantier-2', refused: null },
      ]),
    )
  })

  it('tells only the chantiers named', async () => {
    const chantiers = inMemoryChantiers([
      aChantier({ id: 'chantier-1', sessionId: 'sesn_1' }),
      aChantier({ id: 'chantier-2', sessionId: 'sesn_2' }),
    ])
    const { agent, calls } = fakeAgent()
    await runWith(chantierFakes(chantiers.repository, agent))(
      announceToChantiersUseCase({ contributor: ADMIN, chantierIds: ['chantier-2'], announcement }),
    )

    expect(calls.told.map(({ sessionId }) => sessionId)).toEqual(['sesn_2'])
  })

  it('leaves alone the chantiers closed, ended, or whose agent was never launched', async () => {
    const chantiers = inMemoryChantiers([
      aChantier({ id: 'closed', status: 'closed' }),
      aChantier({ id: 'ended', status: 'ended' }),
      aChantier({ id: 'pending', status: 'pending', sessionId: null }),
    ])
    const { agent, calls } = fakeAgent()
    const result = await runWith(chantierFakes(chantiers.repository, agent))(
      announceToChantiersUseCase({
        contributor: ADMIN,
        chantierIds: ['closed', 'ended', 'pending'],
        announcement,
      }),
    )

    expect(calls.told).toEqual([])
    expect(chantiers.messages).toEqual([])
    expect(result).toEqual(Either.right([]))
  })

  it('says why a session refused, keeps nothing in its thread, and still tells the others', async () => {
    const chantiers = inMemoryChantiers([
      aChantier({ id: 'chantier-1', sessionId: 'sesn_1' }),
      aChantier({ id: 'chantier-2', sessionId: 'sesn_2' }),
    ])
    const { agent, calls } = fakeAgent()
    const refusing = {
      ...agent,
      tell: (sessionId: string, text: string) =>
        sessionId === 'sesn_1' ? Effect.fail(new BudgetReached()) : agent.tell(sessionId, text),
    }
    const result = await runWith(chantierFakes(chantiers.repository, refusing))(
      announceToChantiersUseCase({
        contributor: ADMIN,
        chantierIds: ['chantier-1', 'chantier-2'],
        announcement,
      }),
    )

    expect(calls.told).toEqual([{ sessionId: 'sesn_2', text: 'Nouveauté pour chantier-2' }])
    expect(chantiers.messages.map(({ chantierId }) => chantierId)).toEqual(['chantier-2'])
    expect(result).toEqual(
      Either.right([
        { chantierId: 'chantier-1', refused: BUDGET_REACHED },
        { chantierId: 'chantier-2', refused: null },
      ]),
    )
  })

  it('says so when the agent is unreachable', async () => {
    const chantiers = inMemoryChantiers([aChantier()])
    const { agent } = fakeAgent({
      tell: Effect.fail(new AgentUnavailable('L’agent attend une décision dans la console.')),
    })
    const result = await runWith(chantierFakes(chantiers.repository, agent))(
      announceToChantiersUseCase({ contributor: ADMIN, chantierIds: ['chantier-1'], announcement }),
    )

    expect(result).toEqual(
      Either.right([
        { chantierId: 'chantier-1', refused: 'L’agent attend une décision dans la console.' },
      ]),
    )
  })

  it('is for admins only', async () => {
    const chantiers = inMemoryChantiers([aChantier()])
    const { agent, calls } = fakeAgent()
    const result = await runWith(chantierFakes(chantiers.repository, agent))(
      announceToChantiersUseCase({
        contributor: { id: 'someone', reputation: 10 },
        chantierIds: ['chantier-1'],
        announcement,
      }),
    )

    expect(Either.isLeft(result)).toBe(true)
    expect(calls.told).toEqual([])
  })
})
