import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

test('personal ad switch hides, restores and checks all files before writing', t => {
  const root = mkdtempSync(join(tmpdir(), 'sub2api-ads-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const banner = 'frontend/src/components/common/ProxyAdBanner.vue'
  const docs = ['README.md', 'README_CN.md', 'README_JA.md']
  const script = 'tools/personal-ads.mjs'
  for (const name of [...docs, banner, script]) {
    cpSync(new URL('../' + name, import.meta.url), join(root, name))
  }
  const read = name => readFileSync(join(root, name), 'utf8')
  const run = mode => execFileSync(process.execPath, [join(root, script), mode], { stdio: 'pipe' })
  const snapshot = () => [...docs, banner].map(read)

  run('show')
  const visible = snapshot()
  assert.match(read(banner), /const showProxyAd = true/)
  run('hide')
  const hidden = snapshot()
  for (const name of docs) {
    const rendered = read(name).replace(/<!--[\s\S]*?-->/g, '')
    assert.doesNotMatch(rendered, /assets\/partners|Sponsors|赞助商|スポンサー|support@sub2api\.org/)
    assert.match(rendered, /^## (Overview|项目概述|概要)$/m)
    assert.match(rendered, /assets\/logo\.svg/)
  }
  assert.match(read(banner), /const showProxyAd = false/)
  run('hide')
  assert.deepEqual(snapshot(), hidden)
  run('show')
  assert.deepEqual(snapshot(), visible)

  writeFileSync(join(root, docs[2]), 'unexpected upstream layout')
  const changed = snapshot()
  assert.throws(() => run('hide'))
  assert.deepEqual(snapshot(), changed)
})
