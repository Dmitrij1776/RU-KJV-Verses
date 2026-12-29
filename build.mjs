import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { decodeBkiBytes } from './pulpit/bki.mjs'
import { decodeKjv } from './pulpit/kjv.mjs'

// Do not serialize any Russian verse into the injected scripts.
const ru = await decodeBkiBytes(await readFile('extension/data/bki-2025.pulpit'))
const en = decodeKjv(JSON.parse(await readFile('extension/data/kjv-1769.json')))
const names = bible => ({ books: bible.books.map(({ osis, names }) => ({ osis, names })) })
const counts = Object.fromEntries(ru.books.map(({ osis, chapters }) => [osis,
  Array.from({ length: chapters }, (_, i) => {
    const rows = ru.getChapter(osis, i + 1)
    const english = en.getChapter(osis, i + 1)
    if (rows.length !== english.length || rows.some(({ verse }, j) =>
      verse !== j + 1 || verse !== english[j].verse)) throw Error('Verse mismatch in ' + osis)
    return rows.length
  })
]))
await mkdir('generated', { recursive: true })
await writeFile('generated/index.json', JSON.stringify({ ru: names(ru), en: names(en), counts }))
for (const name of ['background', 'content', 'website']) {
  await build({
    entryPoints: ['src/' + name + '.js'],
    outfile: name === 'website' ? 'website.js' : 'extension/' + name + '.js',
    format: 'iife', bundle: true, target: 'es2022', charset: 'utf8',
    banner: { js: '/* RU-KJV-Verses · github.com/Dmitrij1776/RU-KJV-Verses · Apache-2.0 */' }
  })
}
