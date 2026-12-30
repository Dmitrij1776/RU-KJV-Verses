import { mount } from './preview.js'

// The reader already publishes both editions by book, including italic spans.
// An explicit data base enables embedding on other websites.
const configuredBase = document.currentScript?.getAttribute('data-kjv-data-base')?.trim()
const dataBase = new URL(configuredBase || '/data/', location.href)
if (!dataBase.pathname.endsWith('/')) dataBase.pathname += '/'
dataBase.search = ''
dataBase.hash = ''
const external = dataBase.origin !== location.origin

let current
async function edition(folder, book) {
  const url = new URL(folder + '/' + book + '.json', dataBase)
  const response = await fetch(url, external ? {
    credentials: 'omit',
    referrerPolicy: 'no-referrer'
  } : undefined)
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
}, !configuredBase)
