import { Effect, pipe } from 'effect'
import { Archivist } from '../services/archivist'
import { AgentNews, AgentStatus } from '../services/chantier-agent'
import { allowedTo } from './preconditions'
import { ContributorIdentity } from './types'

export type ArchivistConversation = Pick<AgentNews, 'status' | 'messages'>

const archivist = Effect.serviceFunctions(Archivist)

/** A message the session has not started on yet leaves it waiting: the archivist is at work on it all the same */
const statusOf = ({ status, messages }: AgentNews): AgentStatus =>
  status === 'waiting' && messages.at(-1)?.role === 'person' ? 'working' : status

const conversationOf = (news: AgentNews): ArchivistConversation => ({
  status: statusOf(news),
  messages: news.messages,
})

/** The conversation with the archivist under way, read again whole, or null when there is none */
export function followArchivistUseCase(params: { contributor: ContributorIdentity | null }) {
  return pipe(
    allowedTo(params.contributor, 'admin', 'parler à l’archiviste'),
    Effect.flatMap(() => archivist.current()),
    Effect.flatMap((conversation) =>
      conversation
        ? Effect.map(archivist.news(conversation.sessionId), conversationOf)
        : Effect.succeed(null),
    ),
  )
}
