import { Memory } from '../../../../../../domain/services/agent-memory'
import styles from './AgentMemoryList.module.css'

/** A file of the memory that is not a lesson: where it lies, and what it says */
export default function MemoryEntry({ memory }: { memory: Memory }) {
  return (
    <li className={styles.entry}>
      <p className={styles.path}>{memory.path}</p>
      <p className={styles.content}>{memory.content}</p>
    </li>
  )
}
