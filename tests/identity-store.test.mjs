import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {
  AVATAR_CHOICES,
  DEFAULT_IDLE_REFRESH_SECONDS,
  DEFAULT_PANEL_REFRESH_SECONDS,
  IDENTITY_DOMAIN_NAME,
  IdentityStore,
  computeAvatarHash,
  isValidAvatarImage,
  normalizeAvatar,
  normalizeAvatarImage,
  normalizeDownloadDir,
  normalizeIdentityRecord,
  normalizeRefreshSeconds,
} from '../lib/identity-store.js'
import { LanDropService } from '../lib/server.js'

const IMAGE_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='

function fakeStorageDomain() {
  const records = new Map()
  let closed = 0
  let opens = 0
  return {
    records,
    get closed() { return closed },
    get opens() { return opens },
    async open(spec) {
      opens += 1
      assert.equal(spec.name, IDENTITY_DOMAIN_NAME)
      assert.equal(spec.version, 1)
      assert.ok(spec.tables.profiles.valueSchema)
      return {
        table(name) {
          assert.equal(name, 'profiles')
          return {
            get(key) { return records.get(key) },
            async put(key, value) {
              records.set(key, spec.tables.profiles.valueSchema.parse(value))
            },
          }
        },
        async close() { closed += 1 },
      }
    },
  }
}

async function createService(t, dataDir, storageDomain) {
  const service = new LanDropService({
    port: 0,
    udpPort: 0,
    enableDiscovery: false,
    accessMode: 'off',
    dataDir,
    downloadDir: path.join(dataDir, 'downloads'),
    displayName: 'New default name',
  }, null, { storageDomain })
  await service.start()
  assert.equal(service.fatalError, null)
  t.after(async () => {
    await service.stop()
  })
  return service
}

test('identity record normalization only accepts built-in avatars', () => {
  const cleaned = normalizeIdentityRecord({
    instanceId: 'valid-id-12345',
    displayName: '  测试设备  ',
    avatar: AVATAR_CHOICES[0],
    accessAcknowledged: true,
    updatedAt: 123,
  })
  assert.equal(cleaned.displayName, '测试设备')
  assert.equal(cleaned.avatar, AVATAR_CHOICES[0])
  assert.equal(cleaned.accessAcknowledged, true)
  assert.equal(cleaned.panelRefreshSeconds, DEFAULT_PANEL_REFRESH_SECONDS)
  assert.equal(cleaned.idleRefreshSeconds, DEFAULT_IDLE_REFRESH_SECONDS)
  assert.equal(cleaned.downloadDir, '')
  assert.equal(normalizeDownloadDir('  C:\\Files\\LanDrop  '), 'C:\\Files\\LanDrop')
  assert.equal(normalizeDownloadDir('bad\npath'), '')
  assert.equal(normalizeDownloadDir('x'.repeat(4097)), '')
  assert.equal(normalizeRefreshSeconds(0, 5), 5)
  assert.equal(normalizeRefreshSeconds(86401, 5), 5)
  assert.equal(normalizeRefreshSeconds(45, 5), 45)
  assert.equal(normalizeAvatar('not-an-avatar'), '')
  assert.equal(normalizeAvatar('<script>'), '')
  assert.equal(isValidAvatarImage(IMAGE_DATA_URL), true)
  assert.equal(normalizeAvatarImage(IMAGE_DATA_URL), IMAGE_DATA_URL)
  assert.match(computeAvatarHash(IMAGE_DATA_URL), /^[a-f0-9]{64}$/)
  assert.equal(isValidAvatarImage('data:text/html;base64,PHNjcmlwdD4='), false)
  assert.equal(isValidAvatarImage(`data:image/png;base64,${'A'.repeat(24000)}`), false)
  assert.equal(normalizeIdentityRecord({ avatar: 'script' }).avatar, '')
  assert.throws(() => normalizeIdentityRecord(null), /object/)
  assert.throws(() => normalizeIdentityRecord([]), /object/)
})

test('nickname, avatar, and device id survive losing the whole plugin-local data directory', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'lan-drop-identity-test-'))
  t.after(async () => { await rm(root, { recursive: true, force: true }) })
  const storage = fakeStorageDomain()
  const firstDir = path.join(root, 'first-install')
  const first = await createService(t, firstDir, storage)
  const initialId = first.id
  assert.equal(first.name, 'New default name')
  assert.equal(first.avatar, '')
  assert.equal(storage.records.has('self'), true, 'initial identity should be seeded into DSH storage')

  await first.setDisplayName('保留的昵称')
  await first.setAvatar('🐼')
  await first.setAvatarImage(IMAGE_DATA_URL)
  await first.setClientSettings({ panelRefreshSeconds: 3, idleRefreshSeconds: 45 })
  const sharedDownloads = path.join(root, 'shared-downloads')
  await first.setDownloadDir(sharedDownloads)
  await first.recordTransfer('recent-peer-1')
  assert.equal(storage.records.get('self').displayName, '保留的昵称')
  assert.equal(storage.records.get('self').avatar, '🐼')
  assert.equal(storage.records.get('self').avatarImage, IMAGE_DATA_URL)
  assert.equal(storage.records.get('self').panelRefreshSeconds, 3)
  assert.equal(storage.records.get('self').idleRefreshSeconds, 45)
  assert.equal(storage.records.get('self').downloadDir, path.resolve(sharedDownloads))
  assert.equal(storage.records.get('self').recentPeers[0].id, 'recent-peer-1')
  const local = JSON.parse(await readFile(path.join(firstDir, 'state.json'), 'utf8'))
  assert.equal(local.displayName, '保留的昵称')
  assert.equal(local.avatar, '🐼')
  assert.equal(local.avatarImage, IMAGE_DATA_URL)
  assert.equal(local.panelRefreshSeconds, 3)
  assert.equal(local.idleRefreshSeconds, 45)
  assert.equal(local.downloadDir, path.resolve(sharedDownloads))
  await assert.rejects(() => first.setAvatar('💥'), (error) => error && error.code === 'INVALID_AVATAR')
  await assert.rejects(() => first.setAvatarImage('data:text/html;base64,PHNjcmlwdD4='), (error) => error && error.code === 'INVALID_AVATAR_IMAGE')
  await assert.rejects(() => first.setClientSettings({ panelRefreshSeconds: 0 }), (error) => error && error.code === 'INVALID_REQUEST')
  await first.stop()
  assert.equal(storage.closed, 1)

  // Simulate a fresh plugin install/update: all plugin-local files are gone.
  await rm(firstDir, { recursive: true, force: true })
  const secondDir = path.join(root, 'fresh-install')
  const restored = await createService(t, secondDir, storage)
  assert.equal(storage.opens, 2)
  assert.equal(restored.id, initialId)
  assert.equal(restored.name, '保留的昵称')
  assert.equal(restored.avatar, '🐼')
  assert.equal(restored.avatarImage, IMAGE_DATA_URL)
  assert.equal(restored.downloadDir, path.resolve(sharedDownloads))
  assert.deepEqual(restored.clientSettings, { panelRefreshSeconds: 3, idleRefreshSeconds: 45 })
  assert.ok(restored.recentPeers.get('recent-peer-1') > 0)
  const restoredState = restored.getState()
  assert.equal(restoredState.self.name, '保留的昵称')
  assert.equal(restoredState.self.avatar, '🐼')
  assert.equal(restoredState.self.avatarImage, IMAGE_DATA_URL)
  assert.equal(restoredState.self.downloadDir, path.resolve(sharedDownloads))
  assert.equal(existsSync(restored.downloadDir), true)
  const newLocal = JSON.parse(await readFile(path.join(secondDir, 'state.json'), 'utf8'))
  assert.equal(newLocal.displayName, '保留的昵称')
  assert.equal(newLocal.avatar, '🐼')
  assert.equal(newLocal.avatarImage, IMAGE_DATA_URL)
  assert.equal(newLocal.panelRefreshSeconds, 3)
  assert.equal(newLocal.idleRefreshSeconds, 45)
  assert.equal(newLocal.downloadDir, path.resolve(sharedDownloads))

  await restored.setAvatar('🐼')
  assert.equal(restored.avatar, '🐼')
  assert.equal(restored.avatarImage, '')
})

test('identity store stays optional and reports a missing storage domain cleanly', async () => {
  const store = new IdentityStore(null)
  assert.equal(await store.open(), undefined)
  assert.equal(store.available, false)
  await assert.rejects(() => store.save({ instanceId: 'bad', displayName: '', avatar: '' }), /not available/)
  await store.close()
})
