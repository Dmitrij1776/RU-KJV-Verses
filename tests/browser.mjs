import { chromium, firefox, webkit } from 'playwright'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeBkiBytes } from '../pulpit/bki.mjs'
import { decodeKjv } from '../pulpit/kjv.mjs'

const ru = await decodeBkiBytes(await readFile('extension/data/bki-2025.pulpit'))
const en = decodeKjv(JSON.parse(await readFile('extension/data/kjv-1769.json')))
const html = `<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; padding: 370px 40px 0; font: 20px/2 system-ui }
  #top { position: absolute; top: 0; right: 6px }
  </style><span id="top">Генезис 2:5</span>
  <div>Читайте <span id="ru">1Кор 1:1</span> или <span id="en"><b>1 Cor</b> 1:1</span>.</div>
  <div contenteditable>Ин. 3:16</div><div id="invalid">John 3:99</div>
  <button class="verse-number" data-book-name="Генезис" data-chapter-number="2">5</button>
  <a href="/john3#v16">Иоанна 3:16</a>
  <div class="chapter-outline"><a href="#v5"><span>Генезис 2:5</span></a></div>`

for (const engine of [chromium, firefox, webkit]) {
  const extension = engine === chromium
  test(engine.name() + (extension ? ' extension' : ' website'), async t => {
    const dir = resolve(process.env.CHROME_EXTENSION_DIR || 'extension')
    const browser = extension ? await chromium.launchPersistentContext('', {
      channel: 'chromium', executablePath: process.env.CHROME_PATH, headless: true,
      args: ['--disable-extensions-except=' + dir, '--load-extension=' + dir]
    }) : await engine.launch({ executablePath: engine === firefox ? process.env.FIREFOX_PATH : undefined })
    t.after(() => browser.close())
    const page = await browser.newPage()
    page.setDefaultTimeout(4000)
    page.on('console', msg => { if (msg.type() === 'warning') console.log(msg.text()) })
    page.on('pageerror', console.error)
    await page.context().route('**/*', route => {
      const match = route.request().url().match(/\/data\/(books-ru|books-lite)\/(\w+)\.json$/)
      if (!match) return route.fulfill({ contentType: 'text/html', body: html })
      const bible = match[1] === 'books-ru' ? ru : en
      const book = bible.books.find(b => b.osis === match[2])
      const chapters = Array.from({ length: book.chapters }, (_, n) =>
        bible.getChapter(book.osis, n + 1).map(v => [v.verse, v.text, 0, v.italicSpans]))
      return route.fulfill({ json: { chapters } })
    })
    await page.goto(extension ? 'http://example.test/' : 'https://kingjames.ru/')
    if (!extension) await page.addScriptTag({ path: 'website.js' })
    const card = page.locator('[data-kjv-preview]')
    for (const selector of ['#invalid', '[contenteditable]']) {
      await page.locator(selector).hover()
      await page.waitForTimeout(300)
      assert.equal(await card.count(), 0)
    }
    for (const selector of ['#ru', '#en']) {
      await page.locator(selector).hover()
      await card.waitFor()
      assert.equal(await card.locator('p[lang=ru]').textContent(), ru.getVerse('1Cor', 1, 1).text)
      assert.equal(await card.locator('p[lang=en]').textContent(), en.getVerse('1Cor', 1, 1).text)
      const box = await card.boundingBox()
      assert.ok(box.y + box.height <= (await page.locator(selector).boundingBox()).y)
      const arrow = card.locator('a')
      await arrow.hover()
      await page.waitForTimeout(400)
      assert.equal(await arrow.getAttribute('href'), 'https://kingjames.ru/1cor1#v1')
      if (process.env.SCREENSHOTS) await page.screenshot({path: '/tmp/verses-' + engine.name() + '.png'})
      await page.keyboard.press('Escape')
      await card.waitFor({ state: 'detached' })
    }
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.locator('#top').hover()
    await card.waitFor()
    assert.equal(await card.locator('section').evaluate(n => getComputedStyle(n).colorScheme), 'dark')
    assert.ok((await card.boundingBox()).y > 20)
    assert.equal(await card.locator('a').getAttribute('href'), 'https://kingjames.ru/gen2#v5')
    if (process.env.SCREENSHOTS) await page.screenshot({path: '/tmp/verses-dark-' + engine.name() + '.png'})
    const opened = page.waitForEvent('popup')
    await card.locator('a').click()
    const popup = await opened
    await popup.waitForURL('https://kingjames.ru/gen2#v5')
    await popup.close()
    await page.bringToFront()
    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<span id="new">John 3:16–18</span>'))
    await page.locator('#new').hover()
    await card.locator('sup').first().waitFor()
    assert.equal(await card.locator('sup').count(), 6)
    if (extension) {
      for (const host of ['kingjames.ru', 'www.kingjames.ru']) {
        await page.goto('https://' + host + '/')
        await page.locator('#ru').hover()
        await page.waitForTimeout(400)
        assert.equal(await card.count(), 0)
      }
    } else {
      await page.keyboard.press('Escape')
      await card.waitFor({ state: 'detached' })
      await page.locator('button').hover()
      await card.locator('a[href$="gen2#v5"]').waitFor()
      const outline = page.locator('.chapter-outline a')
      await outline.locator('span').hover()
      await card.waitFor({ state: 'detached' })
      await outline.focus()
      await page.waitForTimeout(450)
      assert.equal(await card.count(), 0)
      await outline.click()
      assert.equal(new URL(page.url()).hash, '#v5')
      await page.locator('#top').hover()
      await card.locator('a[href$="gen2#v5"]').waitFor()
    }
  })
}

// A third-party site can serve the compiled script from a subdirectory and
// request book data from another origin without credentials or a referrer.
test('external website embed', async t => {
  const { createServer } = await import('node:http')
  const requests = []
  const data = createServer((req, res) => {
    requests.push({ url: req.url, headers: req.headers })
    const match = /^\/custom-data\/(books-ru|books-lite)\/(\w+)\.json$/.exec(req.url)
    if (!match) { res.writeHead(404).end(); return }
    const bible = match[1] === 'books-ru' ? ru : en
    const book = bible.books.find(b => b.osis === match[2])
    if (!book) { res.writeHead(404).end(); return }
    const chapters = Array.from({ length: book.chapters }, (_, n) =>
      bible.getChapter(book.osis, n + 1).map(v => [v.verse, v.text, 0, v.italicSpans]))
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    }).end(JSON.stringify({ chapters }))
  })
  const bundle = await readFile('website.js')
  const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () =>
    resolve('http://127.0.0.1:' + server.address().port)))
  const dataOrigin = await listen(data)
  t.after(() => data.close())
  const site = createServer((req, res) => {
    if (req.url === '/demo/assets/ru-kjv-verses.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' }).end(bundle)
    } else {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(
        html + '<script defer src="/demo/assets/ru-kjv-verses.js" data-kjv-data-base="' +
        dataOrigin + '/custom-data"></script>')
    }
  })
  const siteOrigin = await listen(site)
  t.after(() => site.close())
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true })
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.context().addCookies([{ name: 'test', value: 'private', url: dataOrigin }])
  await page.goto(siteOrigin + '/demo/')
  await page.waitForTimeout(300)
  assert.equal(requests.length, 0)
  await page.locator('#invalid').hover()
  await page.waitForTimeout(300)
  assert.equal(requests.length, 0)
  const card = page.locator('[data-kjv-preview]')
  await page.locator('#ru').hover()
  await card.waitFor()
  assert.equal(await card.locator('p[lang=ru]').textContent(), ru.getVerse('1Cor', 1, 1).text)
  assert.equal(await card.locator('p[lang=en]').textContent(), en.getVerse('1Cor', 1, 1).text)
  assert.deepEqual(requests.map(r => r.url).sort(), [
    '/custom-data/books-lite/1Cor.json',
    '/custom-data/books-ru/1Cor.json'
  ])
  for (const { headers } of requests) {
    assert.equal(headers.origin, siteOrigin)
    assert.equal(headers.cookie, undefined)
    assert.equal(headers.referer, undefined)
  }
  await page.keyboard.press('Escape')
  await card.waitFor({ state: 'detached' })
  await page.locator('#en').hover()
  await card.waitFor()
  assert.equal(requests.length, 2)
  assert.equal(await card.locator('a').getAttribute('href'), 'https://kingjames.ru/1cor1#v1')
})
