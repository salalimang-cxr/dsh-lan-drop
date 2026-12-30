import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, context } from 'esbuild'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const watch = process.argv.includes('--watch')

const options = {
  absWorkingDir: root,
  entryPoints: ['src/client/index.tsx'],
  outfile: 'client.js',
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: ['es2020'],
  // React is provided by the DSH client runtime, so it must stay external.
  external: ['react'],
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
  charset: 'utf8',
  legalComments: 'none',
  sourcemap: false,
  logLevel: 'warning',
}

async function emit(result) {
  const bundled = result.outputFiles[0].text.trimEnd()
  const output = [
    '// Generated from src/client/index.tsx by scripts/build-client.mjs. Do not edit by hand.',
    'window.__ModuleLoader__.load({',
    "  id: 'dsh-lan-drop',",
    '  factory(require) {',
    '    const module = { exports: {} }',
    '    const exports = module.exports',
    bundled,
    '    return module.exports',
    '  },',
    '})',
    '',
  ].join('\n')

  await mkdir(path.dirname(path.join(root, 'client.js')), { recursive: true })
  await writeFile(path.join(root, 'client.js'), output, 'utf8')
  console.log(`${watch ? 'Rebuilt' : 'Built'} client.js (${Buffer.byteLength(output)} bytes) from src/client/index.tsx`)
}

if (watch) {
  const ctx = await context({
    ...options,
    plugins: [
      {
        name: 'lan-drop-emit-client',
        setup(buildApi) {
          buildApi.onEnd(async (result) => {
            if (result.errors.length > 0) {
              console.error('Build failed; keeping the previous client.js')
              return
            }
            await emit(result)
          })
        },
      },
    ],
  })
  await ctx.watch()
  console.log('Watching src/client for changes (Ctrl+C to stop)...')
} else {
  const result = await build(options)
  await emit(result)
}
