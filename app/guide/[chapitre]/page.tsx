import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { guideChapterSlugs, guideChapterTitle } from '../guide-docs'
import styles from '../guide.module.css'

type Props = { params: Promise<{ chapitre: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return guideChapterSlugs().map((slug) => ({ chapitre: slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapitre } = await params
  if (!guideChapterSlugs().includes(chapitre)) return {}
  return { title: `${guideChapterTitle(chapitre)} · Mode d'emploi` }
}

/** One chapter of the guide, as written in public/guide/<slug>.md */
export default async function GuideChapterPage({ params }: Props) {
  const { chapitre } = await params
  if (!guideChapterSlugs().includes(chapitre)) notFound()

  const { default: Chapter } = await import(`../../../public/guide/${chapitre}.md`)

  return (
    <article className={styles.doc}>
      <Chapter />
    </article>
  )
}
