import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { zipSync, unzipSync, strToU8 } from 'fflate'
import assert from 'node:assert/strict'
import base from './extension/manifest.json' with { type: 'json' }
import metadata from './package.json' with { type: 'json' }

assert.equal(base.version, metadata.version)
const { browser_specific_settings, background, ...shared } = base
const builds = {
  'Chrome.zip': {
    ...shared, minimum_chrome_version: '121',
    background: { service_worker: background.service_worker }
  },
  'Firefox.xpi': {
    ...shared, browser_specific_settings,
    background: { scripts: background.scripts }
  },
  'Safari-WebKit.zip': {
    ...shared, background: { scripts: background.scripts, persistent: false }
  }
}

// Include only runtime files. The BKI input is already encrypted and compressed.
const files = {}
for (const path of ['LICENSE', 'NOTICE.txt', 'background.js', 'content.js',
  ...Object.values(base.icons), 'data/bki-2025.pulpit', 'data/kjv-1769.json']) {
  files[path] = await readFile('extension/' + path)
}
const dir = 'release/v' + base.version
await mkdir(dir, { recursive: true })
const checksums = []
for (const [platform, manifest] of Object.entries(builds)) {
  const name = 'RU-KJV-Verses-' + platform
  const entries = { 'manifest.json': strToU8(JSON.stringify(manifest, null, 2) + '\n'), ...files }
  const bytes = zipSync(entries, { level: 6, mtime: new Date(2026, 0, 1) })
  const restored = unzipSync(bytes)
  assert.deepEqual(Object.keys(restored).sort(), Object.keys(entries).sort())
  for (const [path, original] of Object.entries(entries)) {
    assert.ok(Buffer.from(restored[path]).equals(original), path)
  }
  await writeFile(dir + '/' + name, bytes)
  checksums.push(createHash('sha256').update(bytes).digest('hex') + '  ' + name)
  console.log(dir + '/' + name, bytes.length, 'bytes')
}
await writeFile(dir + '/SHA256SUMS.txt', checksums.join('\n') + '\n')
