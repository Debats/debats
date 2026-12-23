'use client'

import { ReactNode, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Combobox from '../../../../../components/ui/Combobox'
import { searchSubjects } from '../../../../actions/search-subjects'
import styles from './SubjectPicker.module.css'

interface SubjectPickerProps {
  /** The subject one starts from: never offered */
  subjectId: string
  label: string
  placeholder: string
  /** The address of the next step, which carries the slug of the subject chosen */
  hrefOf: (slug: string) => string
  /** What choosing a subject will do */
  children: ReactNode
}

/** First step of what leads from a subject to another one: which one. The choice is carried by the address. */
export default function SubjectPicker({
  subjectId,
  label,
  placeholder,
  hrefOf,
  children,
}: SubjectPickerProps) {
  const router = useRouter()

  const handleSearch = useCallback(
    async (query: string) => {
      const results = await searchSubjects(query)
      return results
        .filter((subject) => subject.id !== subjectId)
        .map((subject) => ({ id: subject.slug, label: subject.title }))
    },
    [subjectId],
  )

  const handleSelect = useCallback(
    (slug: string) => {
      if (slug) router.push(hrefOf(slug))
    },
    [router, hrefOf],
  )

  return (
    <div className={styles.picker}>
      <p className={styles.lead}>{children}</p>
      <Combobox
        label={label}
        id="other-subject"
        name="other-subject"
        placeholder={placeholder}
        onSearch={handleSearch}
        onSelect={handleSelect}
      />
    </div>
  )
}
