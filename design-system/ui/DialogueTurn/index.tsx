import { ReactNode } from 'react'
import styles from './DialogueTurn.module.css'

/** Who speaks: the person, the assistant answering her, or the site noting something in the margin */
export type DialogueVoice = 'person' | 'assistant' | 'note'

interface DialogueTurnProps {
  voice: DialogueVoice
  children: ReactNode
}

/** One turn of a dialogue with an assistant, its line breaks kept */
export default function DialogueTurn({ voice, children }: DialogueTurnProps) {
  return <p className={styles[voice]}>{children}</p>
}
