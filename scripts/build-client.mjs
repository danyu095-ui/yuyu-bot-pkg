// Builds client.js, the browser half, from the modules in src/client.
//
//   node scripts/build-client.mjs           writes client.js
//   node scripts/build-client.mjs --check   exits 1 when client.js differs from a fresh build
//
// client.js is committed, so `link:` and git installs need no build step. dsh loads it as
// a classic script; the wrapper mirrors packages/client/tsdown.client.ts in
// deepseek-harness: `require` resolves the shell-seeded platform modules (react,
// react-dom, ui-primitives, ...), which therefore stay external.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const PLUGIN = dirname(dirname(fileURLToPath(import.meta.url)))
const OUTPUT = join(PLUGIN, 'client.js')
const PLATFORM_MODULES = ['react', 'react-dom', '@deepseek-ai/dsh-client-ui-primitives']

export async function bundleClient() {
  const result = await build({
    // Region comments name sources relative to the plugin, wherever the script runs from.
    absWorkingDir: PLUGIN,
    entryPoints: ['src/client/index.js'],
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    external: PLATFORM_MODULES,
    // Every source declaration ships, used or not, as in the hand-written bundle.
    treeShaking: false,
    // Readable for debugging in the browser: no minification, and Chinese text stays text.
    charset: 'utf8',
    write: false,
    logLevel: 'silent',
  })
  if (result.warnings.length > 0) throw new Error(`esbuild warnings:\n${result.warnings.map(warning => warning.text).join('\n')}`)
  return [
    '// Generated from src/client by `npm run build` (scripts/build-client.mjs). Do not edit by hand.',
    '// Local 鱼鱼 Bot candidate, 2026-11-15; based on Fei2411 DS-Bot 0.3.6 under Apache-2.0. See NOTICE.',
    'window.__ModuleLoader__.load({',
    '  id: \'yuyu-bot\',',
    '  factory: (require) => {',
    'const module = { exports: {} }',
    result.outputFiles[0].text.trimEnd(),
    // The loader gets a plain exports object tagged as a module, as the tsdown preset
    // emits, rather than esbuild's getter-based `__esModule` object.
    'return Object.defineProperty({ ...module.exports }, Symbol.toStringTag, { value: \'Module\' })',
    '  },',
    '})',
    '',
  ].join('\n')
}

const OFFICE_OUTPUT = join(PLUGIN, 'office.js')

export async function bundleOffice() {
  const result = await build({
    absWorkingDir: PLUGIN,
    entryPoints: ['src/office/cli.js'],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'es2022',
    charset: 'utf8',
    write: false,
    logLevel: 'silent',
    banner: {
      js: '#!/usr/bin/env node\n// Generated from src/office by `npm run build` (scripts/build-client.mjs). Do not edit by hand.',
    },
  })
  if (result.warnings.length > 0) throw new Error(`esbuild warnings:\n${result.warnings.map(warning => warning.text).join('\n')}`)
  return result.outputFiles[0].text
}

// `--only client` / `--only office` builds or checks one of the two outputs. Without
// it both are built, exactly as before: a release still ships whichever of them the
// change touched, and the default never quietly narrows to one file.
const onlyArg = process.argv.findIndex(argument => argument === '--only')
const onlyValue = onlyArg === -1 ? undefined : process.argv[onlyArg + 1]
const inline = process.argv.find(argument => argument.startsWith('--only='))
const only = inline !== undefined ? inline.slice('--only='.length) : onlyValue
// A trailing `--only` with nothing after it is a mistake, not "build everything":
// read as "both" it would rebuild office.js behind the caller's back.
const trailingOnly = onlyArg !== -1 && onlyValue === undefined && inline === undefined
if (trailingOnly) {
  console.error('--only needs a value: client or office')
  process.exit(2)
}
if (only !== undefined && only !== 'client' && only !== 'office') {
  console.error(`--only takes client or office, not ${JSON.stringify(only)}`)
  process.exit(2)
}
const wantClient = only !== 'office'
const wantOffice = only !== 'client'

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const next = wantClient ? await bundleClient() : null
  const office = wantOffice ? await bundleOffice() : null
  if (process.argv.includes('--check')) {
    let current = null, currentOffice = null
    try { current = readFileSync(OUTPUT, 'utf8') } catch { /* missing counts as stale */ }
    try { currentOffice = readFileSync(OFFICE_OUTPUT, 'utf8') } catch { /* missing counts as stale */ }
    const staleClient = wantClient && current !== next
    const staleOffice = wantOffice && currentOffice !== office
    if (staleClient || staleOffice) {
      const which = [staleClient ? 'client.js' : null, staleOffice ? 'office.js' : null].filter(Boolean).join(' and ')
      console.error(`${which} is stale: run \`npm run build\` in yuyu-bot and commit the result`)
      process.exit(1)
    }
  } else {
    if (wantClient) writeFileSync(OUTPUT, next)
    if (wantOffice) writeFileSync(OFFICE_OUTPUT, office)
  }
}
