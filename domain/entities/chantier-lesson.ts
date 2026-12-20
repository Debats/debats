/**
 * What the agent of a chantier proposes to remember for every chantier to
 * come: a correction or a rule a person gave it, worth more than the
 * chantier it was given on. A person keeps it, and it is written into the
 * memory the agent reads at the start of each session, or dismisses it.
 */

export const LESSON_STATUSES = ['proposed', 'kept', 'dismissed'] as const

export type LessonStatus = (typeof LESSON_STATUSES)[number]

export const isLessonStatus = (value: string): value is LessonStatus =>
  (LESSON_STATUSES as readonly string[]).includes(value)

export type ChantierLesson = {
  id: string
  chantierId: string
  title: string
  text: string
  status: LessonStatus
  createdAt: Date
  /** Who kept or dismissed it; null while it is proposed */
  settledBy: string | null
  settledAt: Date | null
}
