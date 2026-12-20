import { Memory } from '../../../../../../domain/services/agent-memory'
import { lessonIn } from '../../../../../../domain/services/chantier-lessons'
import { plural } from '../../../../../../lib/plural'
import LessonEntry from './LessonEntry'
import MemoryEntry from './MemoryEntry'
import styles from './AgentMemoryList.module.css'

interface AgentMemoryListProps {
  memories: Memory[]
}

/** Every file of the memory: the lessons as they read, anything else as it was written */
export default function AgentMemoryList({ memories }: AgentMemoryListProps) {
  if (memories.length === 0) return <p className={styles.count}>La mémoire est vide.</p>
  const entries = memories.map((memory) => ({ memory, lesson: lessonIn(memory) }))
  const lessons = entries.filter(({ lesson }) => lesson !== null).length
  const others = entries.length - lessons
  return (
    <>
      <p className={styles.count}>
        {lessons} {plural(lessons, 'leçon', 'leçons')}
        {others > 0 && ` · ${others} ${plural(others, 'autre fichier', 'autres fichiers')}`}
      </p>
      <ul className={styles.list}>
        {entries.map(({ memory, lesson }) =>
          lesson ? (
            <LessonEntry key={memory.path} lesson={lesson} />
          ) : (
            <MemoryEntry key={memory.path} memory={memory} />
          ),
        )}
      </ul>
    </>
  )
}
