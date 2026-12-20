import { Metadata } from 'next'
import Link from 'next/link'
import { Either } from 'effect'
import { followArchivistUseCase } from '../../../../domain/use-cases/follow-archivist'
import { readAgentMemoryUseCase } from '../../../../domain/use-cases/read-agent-memory'
import { runLive } from '../../../../infra/live-services'
import { getAdminContributor } from '../../../actions/admin-guard'
import styles from '../../drafts/admin-drafts.module.css'
import { CHANTIERS_PATH } from '../hrefs'
import AgentMemoryList from './_components/AgentMemoryList'
import MemoryWorkspace from './_components/MemoryWorkspace'

export const metadata: Metadata = {
  title: 'Mémoire de l’agent',
  robots: { index: false, follow: false },
}

/** What the agent of every chantier reads before it starts, and the archivist to talk it over with */
export default async function AgentMemoryPage() {
  const contributor = await getAdminContributor()
  if (!contributor) {
    return (
      <div className={styles.container}>
        <p className={styles.accessDenied}>Accès refusé.</p>
      </div>
    )
  }

  const [memories, conversation] = await Promise.all([
    runLive(readAgentMemoryUseCase({ contributor })),
    runLive(followArchivistUseCase({ contributor })),
  ])

  return (
    <div className={styles.container}>
      <Link href={CHANTIERS_PATH} className={styles.backLink}>
        ← Chantiers
      </Link>
      <MemoryWorkspace
        conversation={Either.getOrNull(conversation)}
        unreachable={Either.isLeft(conversation) ? conversation.left : undefined}
      >
        <h1 className={styles.title}>MÉMOIRE DE L’AGENT</h1>
        {Either.match(memories, {
          onLeft: (message) => <p className={styles.empty}>{message}</p>,
          onRight: (all) => <AgentMemoryList memories={all} />,
        })}
      </MemoryWorkspace>
    </div>
  )
}
