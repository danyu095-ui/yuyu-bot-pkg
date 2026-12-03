// 候选本地专用：只重建 client.js（基线树没有 src/office，无法跑完整 build-client.mjs）。
// 复用基线脚本导出的 bundleClient()，不改基线源码、不产出 office.js。
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundleClient } from './build-client.mjs'

const PLUGIN = dirname(dirname(fileURLToPath(import.meta.url)))
const OUTPUT = join(PLUGIN, 'client.js')
const next = await bundleClient()
if (process.argv.includes('--check')) {
  let current = null
  try { current = readFileSync(OUTPUT, 'utf8') } catch { /* 缺失即视为 stale */ }
  if (current !== next) { console.error('client.js is stale'); process.exit(1) }
  process.exit(0)
}
writeFileSync(OUTPUT, next)
