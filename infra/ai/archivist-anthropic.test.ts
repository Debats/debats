import { describe, expect, it } from 'vitest'
import { archivistConfig } from './archivist-anthropic'
import { DEFAULT_REPOSITORY_URL } from './chantier-agent-anthropic'

const set = {
  ARCHIVIST_AGENT_ID: 'agent_archivist',
  ARCHIVIST_ENVIRONMENT_ID: 'env_offline',
  CHANTIER_MEMORY_STORE_ID: 'memstore_1',
}

describe('archivistConfig', () => {
  it('is nothing until the archivist, its environment and the memory are all named', () => {
    expect(archivistConfig({})).toBeNull()
    expect(archivistConfig({ ...set, ARCHIVIST_AGENT_ID: '' })).toBeNull()
    expect(archivistConfig({ ...set, ARCHIVIST_ENVIRONMENT_ID: undefined })).toBeNull()
    expect(archivistConfig({ ...set, CHANTIER_MEMORY_STORE_ID: '' })).toBeNull()
  })

  it('mounts the repository the chantiers mount, and caps a conversation at five dollars', () => {
    expect(archivistConfig(set)).toEqual({
      agentId: 'agent_archivist',
      environmentId: 'env_offline',
      memoryStoreId: 'memstore_1',
      repositoryUrl: DEFAULT_REPOSITORY_URL,
      repositoryToken: undefined,
      budgetCents: 500,
    })
  })

  it('takes the repository the chantiers are pointed at', () => {
    expect(
      archivistConfig({
        ...set,
        CHANTIER_REPOSITORY_URL: 'https://github.com/someone/fork',
        CHANTIER_REPOSITORY_TOKEN: 'ghp_x',
      }),
    ).toMatchObject({ repositoryUrl: 'https://github.com/someone/fork', repositoryToken: 'ghp_x' })
  })
})
