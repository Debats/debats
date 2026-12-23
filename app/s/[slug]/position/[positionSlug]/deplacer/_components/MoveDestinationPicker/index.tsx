'use client'

import { useCallback } from 'react'
import { positionMoveHref } from '../../../../../../../../domain/read-models/position-move'
import SubjectPicker from '../../../../../_components/SubjectPicker'

interface MoveDestinationPickerProps {
  /** The subject the position is on: never offered as its destination */
  subject: { id: string; slug: string }
  positionSlug: string
}

/** First step of a move: which subject the position goes to */
export default function MoveDestinationPicker({
  subject,
  positionSlug,
}: MoveDestinationPickerProps) {
  const hrefOf = useCallback(
    (slug: string) => positionMoveHref(subject.slug, positionSlug, slug),
    [subject.slug, positionSlug],
  )

  return (
    <SubjectPicker
      subjectId={subject.id}
      label="Sujet d’arrivée"
      placeholder="Rechercher le sujet d’arrivée…"
      hrefOf={hrefOf}
    >
      Cette position rejoindra le sujet que vous choisissez, avec toutes ses prises de position. Son
      ancienne adresse y conduira.
    </SubjectPicker>
  )
}
