'use client'

import { ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sheet } from '../../../../../../components/ui/DialogueSheet'
import { aboutLesson, LessonInMemory } from '../../../../../../domain/services/chantier-lessons'
import { ArchivistConversation } from '../../../../../../domain/use-cases/follow-archivist'
import { SKIPPED, skippedWhenCut } from '../../../../../../lib/connection-cut'
import { followArchivistAction } from '../../../../../actions/follow-archivist'
import { forgetArchivistConversationAction } from '../../../../../actions/forget-archivist-conversation'
import { tellArchivistAction } from '../../../../../actions/tell-archivist'
import ArchivistDialogue from '../ArchivistDialogue'
import { LessonFocusContext } from './LessonFocus'
import styles from './MemoryWorkspace.module.css'

interface MemoryWorkspaceProps {
  conversation: ArchivistConversation | null
  /** Why the archivist could not be read, when it could not */
  unreachable?: string
  /** The memory, as the server rendered it */
  children: ReactNode
}

/** How often the page asks for news while the archivist works */
const POLL_MS = 6_000

const CUT_WHILE_SENDING =
  'La connexion a été coupée : votre message est peut-être parti. Rechargez la page pour le savoir.'

const answersIn = (conversation: ArchivistConversation | null) =>
  conversation?.messages.filter(({ role }) => role === 'agent').length ?? 0

/**
 * The memory on screen, and the conversation with the archivist beside it.
 * While the archivist works the page asks for news every few seconds; each
 * answer reloads the memory, which the archivist may have changed.
 */
export default function MemoryWorkspace({
  conversation: initial,
  unreachable,
  children,
}: MemoryWorkspaceProps) {
  const router = useRouter()
  const [conversation, setConversation] = useState(initial)
  const [sheet, setSheet] = useState<Sheet>('bar')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(unreachable)
  const [focused, setFocused] = useState<LessonInMemory | null>(null)
  const answersHeard = useRef(answersIn(initial))

  const took = useCallback(
    (next: ArchivistConversation | null) => {
      setConversation(next)
      const answers = answersIn(next)
      if (answers > answersHeard.current) {
        answersHeard.current = answers
        setSheet((current) => (current === 'bar' ? 'half' : current))
        router.refresh()
      }
    },
    [router],
  )

  useEffect(() => {
    if (conversation?.status !== 'working') return
    const poll = async () => {
      const result = await followArchivistAction().catch(skippedWhenCut)
      if (result === SKIPPED) return
      if (result.followed) took(result.conversation)
      else setError(result.message)
    }
    const timer = setInterval(() => void poll(), POLL_MS)
    return () => clearInterval(timer)
  }, [conversation?.status, took])

  /* Shown at once, and at work: the next news brings the message back as the session heard it */
  const send = useCallback(async (asked: string, about: LessonInMemory | null) => {
    const text = about ? aboutLesson(about, asked) : asked
    setSending(true)
    setError(undefined)
    const result = await tellArchivistAction(text)
      .catch(skippedWhenCut)
      .finally(() => setSending(false))
    if (result === SKIPPED) {
      setError(CUT_WHILE_SENDING)
    } else if (result.sent) {
      setFocused(null)
      setConversation((current) => ({
        status: 'working',
        messages: [
          ...(current?.messages ?? []),
          { eventId: `sent-${Date.now()}`, role: 'person', text },
        ],
      }))
    } else {
      setError(result.message)
    }
  }, [])

  const forget = useCallback(async () => {
    const result = await forgetArchivistConversationAction()
    if (!result.forgotten) throw new Error(result.message)
    setConversation(null)
    answersHeard.current = 0
    setError(undefined)
  }, [])

  const focus = useCallback((lesson: LessonInMemory) => {
    setFocused(lesson)
    setSheet((current) => (current === 'bar' ? 'half' : current))
  }, [])

  return (
    <div className={styles.workspace}>
      <LessonFocusContext.Provider value={{ focused, focus }}>
        <div className={styles.main}>{children}</div>
      </LessonFocusContext.Provider>
      <ArchivistDialogue
        conversation={conversation}
        sheet={sheet}
        onSheet={setSheet}
        focused={focused}
        onUnfocus={() => setFocused(null)}
        onSend={(text) => void send(text, focused)}
        onForget={forget}
        sending={sending}
        error={error}
      />
    </div>
  )
}
