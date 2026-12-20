'use client'

import Composer from '../../../../../../components/ui/Composer'
import ConfirmAction from '../../../../../../components/ui/ConfirmAction'
import DialogueSheet, { Sheet } from '../../../../../../components/ui/DialogueSheet'
import DialogueTurn from '../../../../../../design-system/ui/DialogueTurn'
import { AgentStatus } from '../../../../../../domain/services/chantier-agent'
import { LessonInMemory } from '../../../../../../domain/services/chantier-lessons'
import { ArchivistConversation } from '../../../../../../domain/use-cases/follow-archivist'
import styles from './ArchivistDialogue.module.css'

interface ArchivistDialogueProps {
  /** The conversation under way, or null before the first message */
  conversation: ArchivistConversation | null
  sheet: Sheet
  onSheet: (sheet: Sheet) => void
  /** The lesson the next message is about, if one was chosen */
  focused: LessonInMemory | null
  onUnfocus: () => void
  onSend: (text: string) => void
  /** Ends the conversation; rejects with the reason when it cannot */
  onForget: () => Promise<void>
  sending: boolean
  error?: string
}

const STATUS_LINES: Partial<Record<AgentStatus, string>> = {
  working: 'L’archiviste travaille…',
  blocked:
    'L’archiviste est arrêté : le budget de cette conversation est atteint, ou il attend une décision dans la console Anthropic.',
  ended: 'Cette conversation est terminée.',
}

const HANDLE_NOTES: Record<AgentStatus, string> = {
  working: 'Au travail',
  waiting: 'À l’écoute',
  blocked: 'Arrêté',
  ended: 'Terminée',
}

/** What stops a conversation from taking messages: a new one is needed */
const isOver = (status: AgentStatus) => status === 'blocked' || status === 'ended'

/** The conversation with the archivist about the memory, which the site does not keep */
export default function ArchivistDialogue({
  conversation,
  sheet,
  onSheet,
  focused,
  onUnfocus,
  onSend,
  onForget,
  sending,
  error,
}: ArchivistDialogueProps) {
  const status = conversation?.status
  const statusLine = status && STATUS_LINES[status]

  return (
    <DialogueSheet
      label="L’archiviste"
      note="Conversation non conservée"
      handleNote={status ? HANDLE_NOTES[status] : 'À l’écoute'}
      sheet={sheet}
      onSheet={onSheet}
      composer={
        <>
          {focused && (
            <div className={styles.focus}>
              <span className={styles.focusTitle}>À propos de « {focused.title} »</span>
              <button type="button" className={styles.unfocus} onClick={onUnfocus}>
                Retirer
              </button>
            </div>
          )}
          <Composer
            id="archivist-ask"
            label="Votre message à l’archiviste"
            placeholder={
              focused
                ? 'Que faire de cette leçon : la relire, la corriger, la fusionner, la retirer…'
                : 'Dites quelle leçon relire, corriger, fusionner ou retirer…'
            }
            onSend={onSend}
            disabled={sending || (status !== undefined && isOver(status))}
          />
          {conversation && (
            <div className={styles.fate}>
              <ConfirmAction
                triggerLabel="Nouvelle conversation"
                warning="Cette conversation sera effacée, chez Anthropic aussi. Ce que l’archiviste a écrit dans la mémoire reste."
                confirmLabel="Effacer"
                pendingLabel="Effacement…"
                onConfirm={onForget}
              />
            </div>
          )}
        </>
      }
    >
      {conversation?.messages.map((message) => (
        <DialogueTurn
          key={message.eventId}
          voice={message.role === 'person' ? 'person' : 'assistant'}
        >
          {message.text}
        </DialogueTurn>
      ))}
      {statusLine && <p className={styles.status}>{statusLine}</p>}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </DialogueSheet>
  )
}
