/**
 * The words searched, marked where a search hit holds them — in its title, in
 * what tells it apart, in the excerpt of its long text: the reader sees why it
 * was found.
 */

export interface TextPart {
  text: string
  /** Whether this part is one of the words searched */
  found: boolean
}

/**
 * A letter as the search compares it: without its accents, in lower case, a
 * ligature spelled out (« œ » is compared as « oe »)
 */
const folded = (letter: string): string =>
  letter
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

/** A word shorter than this marks too much to tell anything */
const MIN_MARKED_LENGTH = 2

/** A text as the search compares it, each folded letter knowing the letter it comes from */
interface Folded {
  text: string
  /** Per folded letter, where its letter starts and ends in the text read */
  spans: [number, number][]
}

/** A letter may fold into several: each of them keeps the place of the letter */
function fold(text: string): Folded {
  const spans: [number, number][] = []
  let at = 0
  const foldedText = Array.from(text)
    .map((letter) => {
      const plain = folded(letter)
      for (let i = 0; i < plain.length; i++) spans.push([at, at + letter.length])
      at += letter.length
      return plain
    })
    .join('')
  return { text: foldedText, spans }
}

/** Whether a word starts at this place of the folded text: nothing before it, or no letter nor digit */
const startsWord = (haystack: string, at: number): boolean =>
  at === 0 || !/[a-z0-9]/.test(haystack[at - 1])

/**
 * Every stretch of the folded text one of the words covers, as [start, end[.
 * As the search does, a word is found where a word starts, never inside another.
 */
function coveredStretches(haystack: string, words: string[]): [number, number][] {
  return words.flatMap((word) => {
    const stretches: [number, number][] = []
    for (let at = haystack.indexOf(word); at !== -1; at = haystack.indexOf(word, at + 1))
      if (startsWord(haystack, at)) stretches.push([at, at + word.length])
    return stretches
  })
}

/** The stretches in order, those that touch or overlap made one */
function merged(stretches: [number, number][]): [number, number][] {
  return [...stretches]
    .sort((a, b) => a[0] - b[0])
    .reduce<[number, number][]>((kept, [start, end]) => {
      const last = kept[kept.length - 1]
      if (last && start <= last[1]) return [...kept.slice(0, -1), [last[0], Math.max(last[1], end)]]
      return [...kept, [start, end]]
    }, [])
}

/**
 * A text of a hit (its excerpt, its title, what tells it apart) in parts,
 * those that are words of the query told apart. The comparison ignores accents
 * and capitals, as the search does.
 */
export function markedText(text: string, query: string): TextPart[] {
  const haystack = fold(text)
  const words = fold(query)
    .text.split(/[^a-z0-9]+/)
    .filter((word) => word.length >= MIN_MARKED_LENGTH)

  const parts: TextPart[] = []
  let read = 0
  for (const [start, end] of merged(coveredStretches(haystack.text, words))) {
    const from = Math.max(haystack.spans[start][0], read)
    const to = haystack.spans[end - 1][1]
    if (from > read) parts.push({ text: text.slice(read, from), found: false })
    if (to > from) parts.push({ text: text.slice(from, to), found: true })
    read = Math.max(read, to)
  }
  if (read < text.length) parts.push({ text: text.slice(read), found: false })
  return parts
}
