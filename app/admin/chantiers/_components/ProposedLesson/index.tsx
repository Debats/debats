'use client'

import { useState } from 'react'
import { ChantierLesson } from '../../../../../domain/entities/chantier-lesson'
import { LessonDecision } from '../../../../../domain/use-cases/settle-chantier-lesson'
import Button from '../../../../../components/ui/Button'
import { settleChantierLessonAction } from '../../../../actions/settle-chantier-lesson'
import styles from './ProposedLesson.module.css'

interface ProposedLessonProps {
  lesson: ChantierLesson
  /** Kept or dismissed: the lesson leaves the page */
  onSettled: (lessonId: string) => void
}

/**
 * A lesson the agent proposes to remember for every chantier to come. Kept,
 * it is in the memory the agent reads at the start of each session;
 * dismissed, it is gone.
 */
export default function ProposedLesson({ lesson, onSettled }: ProposedLessonProps) {
  const [pending, setPending] = useState<LessonDecision>()
  const [refusal, setRefusal] = useState<string>()

  const settle = async (decision: LessonDecision) => {
    setPending(decision)
    setRefusal(undefined)
    const result = await settleChantierLessonAction(lesson.id, decision)
    if (result.settled) {
      onSettled(lesson.id)
    } else {
      setRefusal(result.message)
      setPending(undefined)
    }
  }

  return (
    <div className={styles.lesson}>
      <p className={styles.label}>Leçon proposée pour tous les chantiers</p>
      <p className={styles.title}>{lesson.title}</p>
      <p className={styles.text}>{lesson.text}</p>
      <div className={styles.actions}>
        <Button
          variant="secondary"
          size="small"
          onClick={() => void settle('keep')}
          disabled={pending !== undefined}
        >
          {pending === 'keep' ? 'Mémorisation…' : 'Retenir'}
        </Button>
        <Button
          variant="link"
          size="small"
          onClick={() => void settle('dismiss')}
          disabled={pending !== undefined}
        >
          Écarter
        </Button>
      </div>
      {refusal && (
        <p className={styles.refusal} role="alert">
          {refusal}
        </p>
      )}
    </div>
  )
}
