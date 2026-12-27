import assert from 'node:assert/strict'
import test from 'node:test'
import { buildRevealCommand } from '../lib/reveal.js'

test('reveal commands select the file in Explorer and reveal it in Finder', () => {
  const windowsPath = 'C:\\Users\\测试 用户\\Downloads\\DSH LAN Drop\\报告.txt'
  assert.deepEqual(buildRevealCommand('win32', windowsPath), {
    command: 'explorer.exe',
    args: ['/select,', windowsPath],
  })

  const macPath = '/Users/test user/Downloads/DSH LAN Drop/报告.txt'
  assert.deepEqual(buildRevealCommand('darwin', macPath), {
    command: 'open',
    args: ['-R', macPath],
  })
})

test('Linux opens the containing folder and unsupported systems fail clearly', () => {
  assert.deepEqual(buildRevealCommand('linux', '/home/test/Downloads/DSH LAN Drop/report.txt'), {
    command: 'xdg-open',
    args: ['/home/test/Downloads/DSH LAN Drop'],
  })
  assert.throws(
    () => buildRevealCommand('aix', '/tmp/file.txt'),
    (error) => error && error.code === 'REVEAL_UNSUPPORTED',
  )
})
