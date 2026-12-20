import { ChantierLesson } from '../entities/chantier-lesson'
import { slugify } from '../value-objects/slug'
import { Memory } from './agent-memory'

export type ProposedLesson = Pick<ChantierLesson, 'title' | 'text'>

export const LESSON_TITLE_MAX_LENGTH = 80
export const LESSON_TEXT_MAX_LENGTH = 2000

const LESSONS_FOLDER = '/lecons'
const SLUG_MAX_LENGTH = 60

function trimmedWithin(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 && trimmed.length <= max ? trimmed : null
}

/** A lesson as the agent proposes it: a short title, and a text that reads without the chantier */
export function parseProposedLesson(body: unknown): { lesson: ProposedLesson } | { error: string } {
  const fields = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {}
  const title = trimmedWithin(fields.title, LESSON_TITLE_MAX_LENGTH)
  const text = trimmedWithin(fields.text, LESSON_TEXT_MAX_LENGTH)
  if (title === null)
    return { error: `Field title must be a string of 1 to ${LESSON_TITLE_MAX_LENGTH} characters` }
  if (text === null)
    return { error: `Field text must be a string of 1 to ${LESSON_TEXT_MAX_LENGTH} characters` }
  return { lesson: { title, text } }
}

/** The lesson as the agent will read it in its memory: one file each, named after its title */
export function memoryOf(lesson: ChantierLesson, chantierTitle: string): Memory {
  const slug = slugify(lesson.title).slice(0, SLUG_MAX_LENGTH).replace(/-$/, '')
  const tag = lesson.id.slice(0, 8)
  return {
    path: `${LESSONS_FOLDER}/${slug ? `${slug}-${tag}` : tag}.md`,
    content: `# ${lesson.title}\n\n${lesson.text}\n\nAppris sur le chantier « ${chantierTitle} ».\n`,
  }
}

export interface LessonInMemory {
  path: string
  title: string
  text: string
  origin: string | null
}

const TITLE_LINE = /^# (.+)\n+/
const ORIGIN_PARAGRAPH = /\n\n(Appris sur [^\n]+)$/

/** A file of the memory read back as a lesson, if it has the form lessons are written in */
export function lessonIn(memory: Memory): LessonInMemory | null {
  const title = TITLE_LINE.exec(memory.content)
  if (!title) return null
  const rest = memory.content.slice(title[0].length).trim()
  const origin = ORIGIN_PARAGRAPH.exec(rest)
  return {
    path: memory.path,
    title: title[1].trim(),
    text: origin ? rest.slice(0, origin.index).trim() : rest,
    origin: origin ? origin[1] : null,
  }
}

/** A message to the archivist about one lesson, which tells it which file is meant */
export function aboutLesson(lesson: Pick<LessonInMemory, 'path' | 'title'>, text: string): string {
  return `À propos de la leçon « ${lesson.title} » (${lesson.path}) :\n\n${text}`
}
