'use client'

import { LessonInMemory } from '../../../../../../domain/services/chantier-lessons'
import { useLessonFocus } from '../MemoryWorkspace/LessonFocus'
import styles from './DiscussLesson.module.css'

/** Points the conversation with the archivist at one lesson */
export default function DiscussLesson({ lesson }: { lesson: LessonInMemory }) {
  const { focused, focus } = useLessonFocus()
  const chosen = focused?.path === lesson.path
  return (
    <button
      type="button"
      className={styles.discuss}
      onClick={() => focus(lesson)}
      disabled={chosen}
      aria-pressed={chosen}
    >
      {chosen ? 'Leçon choisie pour l’archiviste' : 'Discuter de cette leçon'}
    </button>
  )
}
