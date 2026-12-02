import type { MDXComponents } from 'mdx/types'
import Link from 'next/link'
import { pageHref } from './app/guide/guide-docs'

const components: MDXComponents = {
  a: ({ href = '', children }) => <Link href={pageHref(href)}>{children}</Link>,
}

/** Required by @next/mdx: the components a markdown file is rendered with */
export function useMDXComponents(): MDXComponents {
  return components
}
