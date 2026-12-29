import { createHash } from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { matchAt, url } from '../src/match.js'
import index from '../generated/index.json' with { type: 'json' }
import { decodeBkiBytes } from '../pulpit/bki.mjs'

test('RU and EN references in prose, including punctuation and ranges', () => {
  for (const [label, path, last] of [
    ['1Кор 1:1', '1cor1#v1', 1], ['1 Cor 1:1', '1cor1#v1', 1],
    ['Первое послание к Коринфянам 1:1', '1cor1#v1', 1],
    ['Генезис 2:5', 'gen2#v5', 5], ['Быт. 1:1', 'gen1#v1', 1],
    ['Ин. 3:16–18', 'john3#v16', 18], ['II Tim 2:15', '2tim2#v15', 15],
    ['Ps 119:176', 'ps119#v176', 176], ['Matthew 5:1-3', 'matt5#v1', 3]
  ]) {
    const text = 'См. «' + label + '», а также Лук. 1:1.'
    for (let i = 5; i < 5 + label.length; i++) {
      const match = matchAt(text, i)
      assert.ok(match, label)
      assert.equal(url(match.ref), 'https://kingjames.ru/' + path)
      assert.equal(match.ref.last, last)
    }
    assert.equal(matchAt(text, 1), undefined)
    assert.equal(matchAt(text, text.length - 2).ref.book, 'Luke')
  }
})

test('all books resolve, and out-of-bounds addresses are ignored', () => {
  for (const { osis, names } of [...index.ru.books, ...index.en.books]) {
    const text = names.display + ' 1:1'
    assert.equal(matchAt(text, text.length)?.ref.book, osis, text)
  }
  for (const text of ['3:16', 'Цена 12:34', 'John 0:1', 'Быт 51:1', 'Gen 1:32',
    'John 3:18–16', 'Ин 3:16–99', '1Кор 1:1234', 'Ps 119:177', 'myJohn 3:16']) {
    assert.equal(matchAt(text, text.indexOf(':')), undefined, text)
  }
})

test('no plaintext BKI in the browser scripts, encrypted source intact', async () => {
  const data = await readFile('extension/data/bki-2025.pulpit')
  const digest = bytes => createHash('sha256').update(bytes).digest('hex')
  assert.equal(digest(data), '83f8c3279829b972d6cd402f0cdd0e3d602827bdb2e9d906446e93ee91da69d6')
  assert.equal(digest(await readFile('extension/data/kjv-1769.json')), '1a4cd29422918036047e91e8fbe8ccd7797d7b32fad2a52c1d3beccc15c292c9')
  const bible = await decodeBkiBytes(data)
  const scripts = await Promise.all(['extension/background.js', 'extension/content.js', 'website.js']
    .map(path => readFile(path, 'utf8')))
  for (const script of scripts) assert.ok(!script.includes(bible.getVerse('Gen', 1, 1).text))
  assert.equal(Object.values(index.counts).flat().reduce((a, b) => a + b), 31102)
})
