import { LessonInMemory } from '../../../../../../domain/services/chantier-lessons'
import DiscussLesson from '../DiscussLesson'
import styles from './AgentMemoryList.module.css'

/** One lesson, as the agent of a chantier will apply it */
export default function LessonEntry({ lesson }: { lesson: LessonInMemory }) {
  return (
    <li className={styles.entry}>
      <h2 className={styles.lessonTitle}>{lesson.title}</h2>
      <p className={styles.lessonText}>{lesson.text}</p>
      {lesson.origin && <p className={styles.origin}>{lesson.origin}</p>}
      <DiscussLesson lesson={lesson} />
    </li>
  )
}
