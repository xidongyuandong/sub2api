// Personal fork only. Run "node tools/personal-ads.mjs hide" or replace hide with show.
import { readFileSync, writeFileSync } from 'node:fs'

const mode = process.argv[2]
if (!['hide', 'show'].includes(mode) || process.argv.length !== 3) {
  throw new Error('Usage: node tools/personal-ads.mjs hide|show')
}

const hide = mode === 'hide'
const changes = []
function update(name, transform) {
  const file = new URL('../' + name, import.meta.url)
  const before = readFileSync(file, 'utf8')
  const after = transform(before)
  if (before !== after) changes.push({ file, after })
}

// Keep upstream sponsor text intact. Stop if a sync changes the section boundaries.
for (const [file, heading, overview] of [
  ['README.md', 'Sponsors', 'Overview'],
  ['README_CN.md', '赞助商', '项目概述'],
  ['README_JA.md', 'スポンサー', '概要'],
]) {
  update(file, text => {
    const nl = text.includes('\r\n') ? '\r\n' : '\n'
    const lines = text.split(nl)
    const start = lines.indexOf('## ❤️ ' + heading)
    const end = lines.indexOf('## ' + overview)
    const open = '<!-- personal-ads:begin'
    const close = 'personal-ads:end -->'
    const hidden = lines[start - 1] === open
    if (start < 0 || end <= start || hidden !== (lines[end - 1] === close) ||
        lines.includes(open) !== hidden || lines.includes(close) !== hidden ||
        lines.slice(start + 1, hidden ? end - 1 : end).some(line => /^## |-->/.test(line))) {
      throw new Error(`Unexpected sponsor section in ${file}`)
    }
    if (hidden === hide) return text
    if (hide) {
      lines.splice(end, 0, close)
      lines.splice(start, 0, open)
    } else {
      lines.splice(end - 1, 1)
      lines.splice(start - 1, 1)
    }
    return lines.join(nl)
  })
}

update('frontend/src/components/common/ProxyAdBanner.vue', text => {
  const flag = /^const showProxyAd = (true|false)$/m
  if (!flag.test(text)) throw new Error('Missing proxy promotion switch')
  return text.replace(flag, 'const showProxyAd = ' + !hide)
})

// Check every input before writing. No network or automatic Git operations.
for (const { file, after } of changes) writeFileSync(file, after)
console.log(`Personal ads: ${mode} (${changes.length} files updated)`)
