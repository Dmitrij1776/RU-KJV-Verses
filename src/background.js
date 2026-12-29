import { loadParallelBible } from '../pulpit/parallel.mjs'

const runtime = (globalThis.browser ?? chrome).runtime
const bkiUrl = runtime.getURL('data/bki-2025.pulpit')
const kjvUrl = runtime.getURL('data/kjv-1769.json')

// One in-memory library for all tabs, loaded only on a valid reference.
runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== runtime.id || message?.type !== 'passage') return
  const { book, chapter, first, last } = message
  loadParallelBible({ bkiUrl, kjvUrl })
    .then(bible => bible.getPassage(book, chapter, first, last))
    .then(reply, () => reply(null))
  return true
})
