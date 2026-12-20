'use client'

import { createContext, useContext } from 'react'
import { LessonInMemory } from '../../../../../../domain/services/chantier-lessons'

interface LessonFocus {
  /** The lesson the next message to the archivist is about, if any */
  focused: LessonInMemory | null
  focus: (lesson: LessonInMemory) => void
}

export const LessonFocusContext = createContext<LessonFocus>({
  focused: null,
  focus: () => undefined,
})

export const useLessonFocus = () => useContext(LessonFocusContext)
