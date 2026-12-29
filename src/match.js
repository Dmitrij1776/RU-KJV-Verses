import index from '../generated/index.json' with { type: 'json' }
import { createParser } from '../pulpit/references.ts'

const parse = createParser(index)
const titles = new Map(index.ru.books.map(({ osis, names }) => [osis, names.display]))

export function valid({ book, chapter, first, last }) {
  return first > 0 && last >= first && last <= index.counts[book]?.[chapter - 1]
}

export function address({ book, chapter, first, last }) {
  return titles.get(book) + ' ' + chapter + ':' + first + (first === last ? '' : '–' + last)
}

export function url({ book, chapter, first }) {
  return 'https://kingjames.ru/' + book.toLowerCase() + chapter + '#v' + first
}

// Find the address under the caret, including a reference in the middle of prose.
// Try the longest book name first, just as in The-Pulpit's identify().
export function matchAt(text, offset) {
  const numbers = /(?<!\d)\d{1,3}\s*(?:[:：.,]|\s)\s*\d{1,3}(?:\s*[-–—‑]\s*\d{1,3})?(?![\p{L}\d]|\s*[-–—‑]\s*\d)/gu
  for (const match of text.matchAll(numbers)) {
    const end = match.index + match[0].length
    if (offset > end || offset < end - 150) continue
    const lead = text.slice(0, match.index)
    const starts = [...lead.matchAll(/(?<![\p{L}\p{M}\d])(?=[\p{L}\d])/gu)].slice(-10)
    for (const { index: start } of starts) {
      if (start > offset) break
      if (/(?:^|[^\d:])[1-9][\s.‑-]*$/.test(lead.slice(0, start))) continue
      const ref = parse(text.slice(start, end).replace(/\s+/gu, ' '))
      if (ref && valid(ref)) return { ref, start, end }
    }
  }
}
