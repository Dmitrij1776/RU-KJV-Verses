import { mount } from './preview.js'

// The reader already publishes both editions by book, including italic spans.
let current
async function edition(folder, book) {
  const response = await fetch('/data/' + folder + '/' + book + '.json')
  if (!response.ok) throw Error('Book unavailable')
  return (await response.json()).chapters
}

mount(async ({ book, chapter, first, last }) => {
  if (current?.book !== book) {
    const data = Promise.all([edition('books-ru', book), edition('books-lite', book)])
    current = { book, data }
    data.catch(() => { if (current?.data === data) current = null })
  }
  const [ru, en] = await current.data
  const row = ([verse, text, , italicSpans]) => ({ verse, text, italicSpans })
  return ru[chapter - 1].slice(first - 1, last).map((value, i) => ({
    ru: row(value), en: row(en[chapter - 1][first - 1 + i])
  }))
}, true)
