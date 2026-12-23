'use client'

import { useCallback } from 'react'
import { subjectMergeHref } from '../../../../../../domain/read-models/subject-merge'
import SubjectPicker from '../../../_components/SubjectPicker'

interface MergeTargetPickerProps {
  /** The subject that will disappear: never offered as its own target */
  subjectId: string
  subjectSlug: string
}

/** First step of a merge: which subject remains */
export default function MergeTargetPicker({ subjectId, subjectSlug }: MergeTargetPickerProps) {
  const hrefOf = useCallback((slug: string) => subjectMergeHref(subjectSlug, slug), [subjectSlug])

  return (
    <SubjectPicker
      subjectId={subjectId}
      label="Sujet à conserver"
      placeholder="Rechercher le sujet à conserver…"
      hrefOf={hrefOf}
    >
      Ce sujet disparaîtra dans celui que vous choisissez : ses prises de position le rejoindront,
      et son adresse y conduira. Le sujet conservé garde son titre, sa présentation et sa
      problématique.
    </SubjectPicker>
  )
}
